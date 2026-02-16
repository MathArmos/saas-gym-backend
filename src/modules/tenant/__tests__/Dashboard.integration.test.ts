import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../../../app.js';

import {
    setDashboardRepository,
    resetDashboardFactory
} from '../factories/DashboardServiceFactory.js';

import {
    setTenantGoalRepository,
    resetTenantGoalFactory
} from '../factories/TenantGoalServiceFactory.js';

import {
    setPaymentRepository,
    resetPaymentFactory
} from '../factories/PaymentServiceFactory.js';

import {
    setMemberRepository,
    resetMemberFactory
} from '../factories/MemberServiceFactory.js';

import {
    setPlanRepository,
    resetPlanFactory
} from '../factories/PlanServiceFactory.js';

import {
    setModalityRepository,
    resetModalityFactory
} from '../factories/ModalityServiceFactory.js';

import InMemoryDashboardRepository from '../repositories/in-memory/InMemoryDashboardRepository.js';
import InMemoryTenantGoalRepository from '../repositories/in-memory/InMemoryTenantGoalRepository.js';
import InMemoryPaymentRepository from '../repositories/in-memory/InMemoryPaymentRepository.js';
import InMemoryMemberRepository from '../repositories/in-memory/InMemoryMemberRepository.js';
import InMemoryPlanRepository from '../repositories/in-memory/InMemoryPlanRepository.js';
import InMemoryModalityRepository from '../repositories/in-memory/InMemoryModalityRepository.js';

import { PaymentStatus, PaymentMethod, MemberStatus, PlanInterval } from '../models/enums.js';

describe('Dashboard Integration Tests', () => {
    const SUMMARY_URL = '/api/tenant/dashboard/summary';
    const CHARTS_URL = '/api/tenant/dashboard/charts';
    const TEST_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';
    const OTHER_TENANT_ID = '660e8400-e29b-41d4-a716-446655440001';

    let paymentRepository: InMemoryPaymentRepository;
    let memberRepository: InMemoryMemberRepository;
    let planRepository: InMemoryPlanRepository;
    let modalityRepository: InMemoryModalityRepository;
    let tenantGoalRepository: InMemoryTenantGoalRepository;
    let dashboardRepository: InMemoryDashboardRepository;

    let planId: string;
    let planId2: string;
    let memberId1: string;
    let memberId2: string;
    let memberId3: string;

    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    // Helper to generate JWT tokens
    const generateToken = (role: string = 'ADMIN', tenantId: string = TEST_TENANT_ID) => {
        return jwt.sign(
            { sub: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    beforeAll(async () => {
        // Initialize repositories
        paymentRepository = new InMemoryPaymentRepository();
        memberRepository = new InMemoryMemberRepository();
        planRepository = new InMemoryPlanRepository();
        modalityRepository = new InMemoryModalityRepository();
        tenantGoalRepository = new InMemoryTenantGoalRepository();

        // Set repositories in factories
        setPaymentRepository(paymentRepository);
        setMemberRepository(memberRepository);
        setPlanRepository(planRepository);
        setModalityRepository(modalityRepository);
        setTenantGoalRepository(tenantGoalRepository);

        // Create dashboard repository with dependencies
        dashboardRepository = new InMemoryDashboardRepository(
            paymentRepository,
            memberRepository,
            planRepository,
            tenantGoalRepository
        );
        setDashboardRepository(dashboardRepository);

        // Create modality and plans
        const modality = await modalityRepository.create({
            tenantId: TEST_TENANT_ID,
            name: 'Musculacao'
        });

        const plan1 = await planRepository.create({
            tenantId: TEST_TENANT_ID,
            name: 'Plano Mensal',
            description: 'Acesso mensal',
            priceCents: 10000,
            interval: PlanInterval.MONTHLY,
            trialDays: 0,
            modalityId: modality.id
        });
        planId = plan1.id;

        const plan2 = await planRepository.create({
            tenantId: TEST_TENANT_ID,
            name: 'Plano Trimestral',
            description: 'Acesso trimestral',
            priceCents: 25000,
            interval: PlanInterval.QUARTERLY,
            trialDays: 0,
            modalityId: modality.id
        });
        planId2 = plan2.id;
    });

    beforeEach(async () => {
        // Clear test data
        paymentRepository.clear();
        memberRepository.clear();
        tenantGoalRepository.clear();

        // Create test members
        const member1 = await memberRepository.create({
            tenantId: TEST_TENANT_ID,
            name: 'Membro 1',
            cpf: '12345678901',
            birthDate: '1990-01-01',
            phone: '11999999999',
            email: 'membro1@test.com',
            planId: planId,
            paymentMethod: PaymentMethod.PIX
        });
        memberId1 = member1.id;

        // Activate member 1
        await memberRepository.update(memberId1, TEST_TENANT_ID, {
            status: MemberStatus.ACTIVE
        });

        const member2 = await memberRepository.create({
            tenantId: TEST_TENANT_ID,
            name: 'Membro 2',
            cpf: '12345678902',
            birthDate: '1985-05-15',
            phone: '11988888888',
            email: 'membro2@test.com',
            planId: planId,
            paymentMethod: PaymentMethod.CREDIT_CARD
        });
        memberId2 = member2.id;

        // Activate member 2
        await memberRepository.update(memberId2, TEST_TENANT_ID, {
            status: MemberStatus.ACTIVE
        });

        const member3 = await memberRepository.create({
            tenantId: TEST_TENANT_ID,
            name: 'Membro 3',
            cpf: '12345678903',
            birthDate: '1995-10-20',
            phone: '11977777777',
            email: 'membro3@test.com',
            planId: planId2,
            paymentMethod: PaymentMethod.PIX
        });
        memberId3 = member3.id;

        // Activate member 3
        await memberRepository.update(memberId3, TEST_TENANT_ID, {
            status: MemberStatus.ACTIVE
        });
    });

    afterAll(() => {
        resetDashboardFactory();
        resetTenantGoalFactory();
        resetPaymentFactory();
        resetMemberFactory();
        resetPlanFactory();
        resetModalityFactory();
    });

    // Helper function to create payment with specific status and date
    const createPayment = async (
        memberId: string,
        amountCents: number,
        status: PaymentStatus,
        dueDate: Date,
        paymentDate: Date | null = null
    ) => {
        const payment = await paymentRepository.create({
            tenantId: TEST_TENANT_ID,
            memberId,
            amountCents,
            dueDate,
            description: 'Mensalidade'
        });

        // Update status and paymentDate directly in the repository
        const payments = await paymentRepository.findAll(TEST_TENANT_ID);
        const paymentToUpdate = payments.find(p => p.id === payment.id);
        if (paymentToUpdate) {
            (paymentToUpdate as any).status = status;
            (paymentToUpdate as any).paymentDate = paymentDate;
        }

        return payment;
    };

    // =========================================================================
    // GET /api/tenant/dashboard/summary
    // =========================================================================
    describe('GET /api/tenant/dashboard/summary', () => {
        it('should return summary with correct revenue data', async () => {
            const thisMonthDate = new Date(currentYear, currentMonth - 1, 15);

            // Create confirmed payments
            await createPayment(memberId1, 10000, PaymentStatus.CONFIRMED, thisMonthDate, thisMonthDate);
            await createPayment(memberId2, 10000, PaymentStatus.MANUAL, thisMonthDate, thisMonthDate);

            // Create pending payment
            await createPayment(memberId3, 25000, PaymentStatus.PENDING, thisMonthDate);

            const token = generateToken();
            const response = await request(app)
                .get(SUMMARY_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('totalRevenueCents');
            expect(response.body).toHaveProperty('expectedRevenueCents');
            expect(response.body).toHaveProperty('activeSubscriptions');
            expect(response.body).toHaveProperty('delinquencyRate');
            expect(response.body).toHaveProperty('period');

            expect(response.body.totalRevenueCents).toBe(20000); // 10000 + 10000
            expect(response.body.expectedRevenueCents).toBe(25000);
            expect(response.body.activeSubscriptions).toBe(3);
            expect(response.body.period.month).toBe(currentMonth);
            expect(response.body.period.year).toBe(currentYear);
        });

        it('should calculate delinquency rate correctly', async () => {
            const thisMonthDate = new Date(currentYear, currentMonth - 1, 15);

            // Create payments: 2 overdue, 2 confirmed (total 4)
            await createPayment(memberId1, 10000, PaymentStatus.OVERDUE, thisMonthDate);
            await createPayment(memberId2, 10000, PaymentStatus.OVERDUE, thisMonthDate);
            await createPayment(memberId3, 10000, PaymentStatus.CONFIRMED, thisMonthDate, thisMonthDate);
            await createPayment(memberId1, 10000, PaymentStatus.CONFIRMED, thisMonthDate, thisMonthDate);

            const token = generateToken();
            const response = await request(app)
                .get(SUMMARY_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.delinquencyRate).toBe(50); // 2/4 = 50%
        });

        it('should return zeros when no payments exist', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(SUMMARY_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.totalRevenueCents).toBe(0);
            expect(response.body.expectedRevenueCents).toBe(0);
            expect(response.body.delinquencyRate).toBe(0);
        });

        it('should return 401 when auth token is not provided', async () => {
            const response = await request(app).get(SUMMARY_URL);

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });

        it('should accept year and month parameters', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(SUMMARY_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({
                    tenantId: TEST_TENANT_ID,
                    year: currentYear,
                    month: 6
                });

            expect(response.status).toBe(200);
            expect(response.body.period.month).toBe(6);
            expect(response.body.period.year).toBe(currentYear);
        });

        it('should return 400 for invalid month', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(SUMMARY_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({
                    tenantId: TEST_TENANT_ID,
                    month: 13
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should not include data from other tenants', async () => {
            const thisMonthDate = new Date(currentYear, currentMonth - 1, 15);

            // Create payment for TEST_TENANT
            await createPayment(memberId1, 10000, PaymentStatus.CONFIRMED, thisMonthDate, thisMonthDate);

            // Create payment for OTHER_TENANT (directly in repository)
            const otherPayment = await paymentRepository.create({
                tenantId: OTHER_TENANT_ID,
                memberId: 'other-member-id',
                amountCents: 50000,
                dueDate: thisMonthDate
            });
            const payments = await paymentRepository.findAll(OTHER_TENANT_ID);
            const p = payments.find(p => p.id === otherPayment.id);
            if (p) {
                (p as any).status = PaymentStatus.CONFIRMED;
                (p as any).paymentDate = thisMonthDate;
            }

            const token = generateToken();
            const response = await request(app)
                .get(SUMMARY_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.totalRevenueCents).toBe(10000); // Only TEST_TENANT payment
        });
    });

    // =========================================================================
    // GET /api/tenant/dashboard/charts
    // =========================================================================
    describe('GET /api/tenant/dashboard/charts', () => {
        it('should return all chart data', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(CHARTS_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('period');
            expect(response.body).toHaveProperty('revenueMonthly');
            expect(response.body).toHaveProperty('paymentStatus');
            expect(response.body).toHaveProperty('revenueVsGoal');
            expect(response.body).toHaveProperty('delinquencyRate');
            expect(response.body).toHaveProperty('membersByPlan');
            expect(response.body).toHaveProperty('growth');
            expect(response.body).toHaveProperty('paymentMethods');

            expect(Array.isArray(response.body.revenueMonthly)).toBe(true);
            expect(Array.isArray(response.body.paymentStatus)).toBe(true);
            expect(Array.isArray(response.body.membersByPlan)).toBe(true);
        });

        it('should return members by plan distribution', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(CHARTS_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);

            const membersByPlan = response.body.membersByPlan;
            expect(membersByPlan.length).toBe(2); // 2 different plans

            const plan1Data = membersByPlan.find((p: { planId: string }) => p.planId === planId);
            const plan2Data = membersByPlan.find((p: { planId: string }) => p.planId === planId2);

            expect(plan1Data.count).toBe(2); // member1 and member2
            expect(plan2Data.count).toBe(1); // member3
        });

        it('should return payment method distribution', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(CHARTS_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);

            const paymentMethods = response.body.paymentMethods;
            const pixData = paymentMethods.find((p: { method: string }) => p.method === 'PIX');
            const ccData = paymentMethods.find((p: { method: string }) => p.method === 'CREDIT_CARD');

            expect(pixData.count).toBe(2); // member1 and member3
            expect(ccData.count).toBe(1); // member2
        });

        it('should return revenue vs goal data when goals exist', async () => {
            // Create a goal for current month
            await tenantGoalRepository.create({
                tenantId: TEST_TENANT_ID,
                year: currentYear,
                month: currentMonth,
                revenueCents: 100000
            });

            const token = generateToken();
            const response = await request(app)
                .get(CHARTS_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);

            const revenueVsGoal = response.body.revenueVsGoal;
            const currentMonthData = revenueVsGoal.find((r: { period: string }) => {
                const [year, month] = r.period.split('-').map(Number);
                return year === currentYear && month === currentMonth;
            });

            if (currentMonthData) {
                expect(currentMonthData.goalCents).toBe(100000);
            }
        });

        it('should accept custom date range', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(CHARTS_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({
                    tenantId: TEST_TENANT_ID,
                    startDate: `${currentYear}-01`,
                    endDate: `${currentYear}-06`
                });

            expect(response.status).toBe(200);
            expect(response.body.period.start).toBe(`${currentYear}-01`);
            expect(response.body.period.end).toBe(`${currentYear}-06`);

            // Should have 6 months of data
            expect(response.body.revenueMonthly.length).toBe(6);
        });

        it('should return 400 for invalid date format', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(CHARTS_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({
                    tenantId: TEST_TENANT_ID,
                    startDate: '2024/01'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when startDate is after endDate', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(CHARTS_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({
                    tenantId: TEST_TENANT_ID,
                    startDate: '2024-12',
                    endDate: '2024-01'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when period exceeds 24 months', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(CHARTS_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({
                    tenantId: TEST_TENANT_ID,
                    startDate: '2022-01',
                    endDate: '2024-06'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 401 when auth token is not provided', async () => {
            const response = await request(app).get(CHARTS_URL);

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });

        it('should return empty arrays when no data exists', async () => {
            // Clear all members to have no data
            memberRepository.clear();

            const token = generateToken();
            const response = await request(app)
                .get(CHARTS_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.membersByPlan).toEqual([]);
            expect(response.body.paymentMethods).toEqual([]);
        });
    });
});
