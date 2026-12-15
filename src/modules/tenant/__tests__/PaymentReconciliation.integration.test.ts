import { jest } from '@jest/globals';
import type PaymentService from '../services/PaymentService.js';
import InMemoryPaymentRepository from '../repositories/in-memory/InMemoryPaymentRepository.js';
import InMemoryMemberRepository from '../repositories/in-memory/InMemoryMemberRepository.js';
import { InMemoryGatewayConfigRepository } from '../repositories/in-memory/InMemoryGatewayConfigRepository.js';
import { PaymentStatus, PaymentMethod } from '../models/enums.js';
import type { IPaymentGatewayOperations } from '../../../shared/integrations/interfaces/index.js';

// Em ESM o namespace do módulo é somente leitura, então jest.spyOn não consegue
// trocar retryWithBackoff. O mock precisa ser registrado antes de o PaymentService
// ser carregado, por isso o import dinâmico. Função simples (não jest.fn) para
// não ser zerada pelo resetMocks da config.
jest.unstable_mockModule('../../../shared/utils/retry.js', () => ({
    retryWithBackoff: (fn: () => unknown) => fn(),
}));

const { default: PaymentServiceImpl } = await import('../services/PaymentService.js');

describe('PaymentReconciliation — Service Layer', () => {
    const TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';
    const PLAN_ID = '880e8400-e29b-41d4-a716-446655440003';
    const GATEWAY_CUSTOMER_ID = 'cus_asaas_123';

    let paymentRepository: InMemoryPaymentRepository;
    let memberRepository: InMemoryMemberRepository;
    let gatewayConfigRepository: InMemoryGatewayConfigRepository;
    let mockGateway: jest.Mocked<IPaymentGatewayOperations>;
    let paymentService: PaymentService;
    let memberId: string;

    const getFutureDate = (daysAhead = 7): Date => {
        const d = new Date();
        d.setDate(d.getDate() + daysAhead);
        d.setHours(0, 0, 0, 0);
        return d;
    };

    beforeEach(async () => {
        paymentRepository = new InMemoryPaymentRepository();
        memberRepository = new InMemoryMemberRepository();
        gatewayConfigRepository = new InMemoryGatewayConfigRepository();

        mockGateway = {
            createPayment: jest.fn(),
            getPayment: jest.fn(),
            cancelPayment: jest.fn(),
            receivePaymentManual: jest.fn(),
            resendPaymentNotification: jest.fn(),
            createSubscription: jest.fn(),
            cancelSubscription: jest.fn()
        } as unknown as jest.Mocked<IPaymentGatewayOperations>;

        paymentService = new PaymentServiceImpl(
            paymentRepository,
            memberRepository as any,
            gatewayConfigRepository,
            mockGateway
        );

        // Seed: member with gateway customer — capture real ID
        const member = await memberRepository.create({
            tenantId: TENANT_ID,
            name: 'Test Member',
            email: 'test@test.com',
            cpf: '12345678901',
            birthDate: '1990-01-01',
            phone: '11999999999',
            planId: PLAN_ID,
            paymentMethod: PaymentMethod.PIX
        });
        memberId = member.id;

        await memberRepository.updateGatewayIds(memberId, TENANT_ID, GATEWAY_CUSTOMER_ID);

        // Seed: active gateway config
        await gatewayConfigRepository.create({
            tenantId: TENANT_ID,
            provider: 'ASAAS' as any,
            apiKey: 'test-api-key',
            environment: 'SANDBOX' as any
        });
    });

    // Helper to create a payment already in GATEWAY_PENDING state
    const createGatewayPendingPayment = async (overrides: { retryCount?: number; memberIdOverride?: string } = {}) => {
        const payment = await paymentRepository.create({
            tenantId: TENANT_ID,
            memberId: overrides.memberIdOverride ?? memberId,
            amountCents: 15000,
            dueDate: getFutureDate(7)
        });

        await paymentRepository.update(payment.id, TENANT_ID, {
            status: PaymentStatus.GATEWAY_PENDING,
            retryCount: overrides.retryCount ?? 3
        });

        return paymentRepository.findById(payment.id, TENANT_ID);
    };

    // -------------------------------------------------------------------------
    // getGatewayPendingPayments
    // -------------------------------------------------------------------------

    describe('getGatewayPendingPayments', () => {
        it('returns only GATEWAY_PENDING payments for the tenant', async () => {
            await createGatewayPendingPayment();
            const confirmedPayment = await paymentRepository.create({
                tenantId: TENANT_ID,
                memberId,
                amountCents: 5000,
                dueDate: getFutureDate(10)
            });
            await paymentRepository.update(confirmedPayment.id, TENANT_ID, {
                status: PaymentStatus.CONFIRMED
            });

            const pending = await paymentService.getGatewayPendingPayments(TENANT_ID);

            expect(pending).toHaveLength(1);
            expect(pending[0]!.status).toBe(PaymentStatus.GATEWAY_PENDING);
        });

        it('returns empty array when no GATEWAY_PENDING payments', async () => {
            const pending = await paymentService.getGatewayPendingPayments(TENANT_ID);
            expect(pending).toHaveLength(0);
        });

        it('does not return payments from other tenants', async () => {
            const OTHER_TENANT = '660e8400-e29b-41d4-a716-446655440001';
            const p = await paymentRepository.create({
                tenantId: OTHER_TENANT,
                memberId,
                amountCents: 5000,
                dueDate: getFutureDate(7)
            });
            await paymentRepository.update(p.id, OTHER_TENANT, {
                status: PaymentStatus.GATEWAY_PENDING
            });

            const pending = await paymentService.getGatewayPendingPayments(TENANT_ID);
            expect(pending).toHaveLength(0);
        });
    });

    // -------------------------------------------------------------------------
    // retryGatewayCreation — success
    // -------------------------------------------------------------------------

    describe('retryGatewayCreation — success', () => {
        it('updates payment to PENDING with gatewayPaymentId on successful gateway call', async () => {
            const payment = await createGatewayPendingPayment();

            (mockGateway.createPayment as jest.MockedFunction<any>).mockResolvedValue({
                id: 'pay_asaas_abc',
                invoiceUrl: 'https://asaas.com/invoice/abc'
            });

            await paymentService.retryGatewayCreation(payment!.id, TENANT_ID);

            const updated = await paymentRepository.findById(payment!.id, TENANT_ID);
            expect(updated!.status).toBe(PaymentStatus.PENDING);
            expect(updated!.gatewayPaymentId).toBe('pay_asaas_abc');
            expect(updated!.gatewayInvoiceUrl).toBe('https://asaas.com/invoice/abc');
        });

        it('does not increment retryCount on success', async () => {
            const payment = await createGatewayPendingPayment({ retryCount: 5 });

            (mockGateway.createPayment as jest.MockedFunction<any>).mockResolvedValue({
                id: 'pay_asaas_xyz',
                invoiceUrl: null
            });

            await paymentService.retryGatewayCreation(payment!.id, TENANT_ID);

            const updated = await paymentRepository.findById(payment!.id, TENANT_ID);
            expect(updated!.retryCount).toBe(5); // unchanged
        });
    });

    // -------------------------------------------------------------------------
    // retryGatewayCreation — failure
    // -------------------------------------------------------------------------

    describe('retryGatewayCreation — failure', () => {
        it('increments retryCount and updates lastRetryAt on gateway error', async () => {
            const payment = await createGatewayPendingPayment({ retryCount: 3 });

            (mockGateway.createPayment as jest.MockedFunction<any>).mockRejectedValue(
                new Error('Gateway timeout')
            );

            await paymentService.retryGatewayCreation(payment!.id, TENANT_ID);

            const updated = await paymentRepository.findById(payment!.id, TENANT_ID);
            expect(updated!.retryCount).toBe(4);
            expect(updated!.lastRetryAt).not.toBeNull();
            expect(updated!.status).toBe(PaymentStatus.GATEWAY_PENDING);
        });

        it('sets GATEWAY_FAILED when retryCount reaches 10', async () => {
            const payment = await createGatewayPendingPayment({ retryCount: 9 });

            (mockGateway.createPayment as jest.MockedFunction<any>).mockRejectedValue(
                new Error('Gateway unavailable')
            );

            await paymentService.retryGatewayCreation(payment!.id, TENANT_ID);

            const updated = await paymentRepository.findById(payment!.id, TENANT_ID);
            expect(updated!.retryCount).toBe(10);
            expect(updated!.status).toBe(PaymentStatus.GATEWAY_FAILED);
        });

        it('sets GATEWAY_FAILED when retryCount exceeds 10', async () => {
            const payment = await createGatewayPendingPayment({ retryCount: 11 });

            (mockGateway.createPayment as jest.MockedFunction<any>).mockRejectedValue(
                new Error('Still down')
            );

            await paymentService.retryGatewayCreation(payment!.id, TENANT_ID);

            const updated = await paymentRepository.findById(payment!.id, TENANT_ID);
            expect(updated!.status).toBe(PaymentStatus.GATEWAY_FAILED);
        });
    });

    // -------------------------------------------------------------------------
    // retryGatewayCreation — guard cases
    // -------------------------------------------------------------------------

    describe('retryGatewayCreation — guards', () => {
        it('is a no-op when payment is not GATEWAY_PENDING', async () => {
            const payment = await paymentRepository.create({
                tenantId: TENANT_ID,
                memberId,
                amountCents: 10000,
                dueDate: getFutureDate(7)
            });
            // status stays PENDING

            await paymentService.retryGatewayCreation(payment.id, TENANT_ID);

            expect(mockGateway.createPayment).not.toHaveBeenCalled();
            const unchanged = await paymentRepository.findById(payment.id, TENANT_ID);
            expect(unchanged!.status).toBe(PaymentStatus.PENDING);
        });

        it('is a no-op when payment does not exist', async () => {
            await paymentService.retryGatewayCreation('non-existent-id', TENANT_ID);
            expect(mockGateway.createPayment).not.toHaveBeenCalled();
        });

        it('does not call gateway when member has no gatewayCustomerId', async () => {
            // Create member without gatewayCustomerId
            const noGwMember = await memberRepository.create({
                tenantId: TENANT_ID,
                name: 'No GW Member',
                email: 'nogw@test.com',
                cpf: '99999999999',
                birthDate: '1990-01-01',
                phone: '11999999998',
                planId: PLAN_ID,
                paymentMethod: PaymentMethod.PIX
            });

            const payment = await createGatewayPendingPayment({ memberIdOverride: noGwMember.id });

            await paymentService.retryGatewayCreation(payment!.id, TENANT_ID);

            expect(mockGateway.createPayment).not.toHaveBeenCalled();
        });
    });
});
