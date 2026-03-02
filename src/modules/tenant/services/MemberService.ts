import { Member, CreateMemberData, UpdateMemberData } from '../models/Member';
import { Plan } from '../models/Plan';
import { PaymentMethod, PlanInterval, MemberStatus } from '../models/enums';
import InMemoryMemberRepository from '../repositories/in-memory/InMemoryMemberRepository';
import PrismaMemberRepository from '../repositories/prisma/PrismaMemberRepository';
import InMemoryPlanRepository from '../repositories/in-memory/InMemoryPlanRepository';
import PrismaPlanRepository from '../repositories/prisma/PrismaPlanRepository';
import { IGatewayConfigRepository } from '../repositories/IGatewayConfigRepository';
import { NotFoundError, ConflictError, ValidationError, AppError } from '../../../shared/errors';
import {
    IPaymentGateway,
    CreateCustomerData,
    CreateSubscriptionData,
    BillingType,
    PaymentCycle
} from '../../../shared/integrations/interfaces/IPaymentGateway';
import PaymentGatewayFactory from '../../../shared/integrations/gateways/PaymentGatewayFactory';

type MemberRepository = InMemoryMemberRepository | PrismaMemberRepository;
type PlanRepository = InMemoryPlanRepository | PrismaPlanRepository;

// Interface para o adaptador local que usa a interface genérica
export interface IMemberPaymentGateway {
    createCustomer(
        member: CreateMemberData,
        gateway: IPaymentGateway
    ): Promise<{ customerId: string }>;
    createSubscription(
        member: CreateMemberData,
        plan: Plan,
        customerId: string,
        gateway: IPaymentGateway
    ): Promise<{ subscriptionId: string }>;
}

// Adaptador que converte dados do Member para a interface genérica do Gateway
class MemberGatewayAdapter implements IMemberPaymentGateway {

    private mapPaymentMethodToBillingType(paymentMethod: PaymentMethod): BillingType {
        const mapping: Record<PaymentMethod, BillingType> = {
            [PaymentMethod.PIX]: 'PIX',
            [PaymentMethod.CREDIT_CARD]: 'CREDIT_CARD',
            [PaymentMethod.BOLETO]: 'BOLETO',
            [PaymentMethod.DEBIT_ACCOUNT]: 'DEBIT'
        };
        return mapping[paymentMethod];
    }

    private mapPlanIntervalToCycle(interval: PlanInterval): PaymentCycle {
        const mapping: Record<PlanInterval, PaymentCycle> = {
            [PlanInterval.MONTHLY]: 'MONTHLY',
            [PlanInterval.QUARTERLY]: 'QUARTERLY',
            [PlanInterval.SEMIANNUALLY]: 'SEMIANNUALLY',
            [PlanInterval.YEARLY]: 'YEARLY'
        };
        return mapping[interval];
    }

    async createCustomer(
        member: CreateMemberData,
        gateway: IPaymentGateway
    ): Promise<{ customerId: string }> {
        const customerData: CreateCustomerData = {
            name: member.name,
            document: member.cpf,
            email: member.email,
            phone: member.phone,
            externalReference: `member_${member.tenantId}`
        };

        if (member.mobilePhone) customerData.mobilePhone = member.mobilePhone;
        if (member.postalCode || member.address || member.addressNumber) {
            customerData.address = {};
            if (member.postalCode) customerData.address.postalCode = member.postalCode;
            if (member.address) customerData.address.street = member.address;
            if (member.addressNumber) customerData.address.number = member.addressNumber;
        }

        const customer = await gateway.createCustomer(customerData);
        return { customerId: customer.id };
    }

    async createSubscription(
        member: CreateMemberData,
        plan: Plan,
        customerId: string,
        gateway: IPaymentGateway
    ): Promise<{ subscriptionId: string }> {
        const rawDate = member.membershipStartsAt ? new Date(member.membershipStartsAt) : new Date();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const nextDueDate = (rawDate < today ? today : rawDate).toISOString().split('T')[0]!;

        const subscriptionData: CreateSubscriptionData = {
            customerId,
            billingType: this.mapPaymentMethodToBillingType(member.paymentMethod),
            value: plan.priceCents / 100,
            cycle: this.mapPlanIntervalToCycle(plan.interval),
            startDate: nextDueDate,
            description: `Assinatura ${plan.name}`,
            externalReference: `member_${member.tenantId}`
        };

        if (member.paymentMethod === PaymentMethod.CREDIT_CARD && member.creditCard) {
            if (!member.postalCode || !member.addressNumber) {
                throw new ValidationError('CEP e numero do endereco sao obrigatorios para pagamento com cartao');
            }

            if (!member.remoteIp) {
                throw new ValidationError('IP do cliente e obrigatorio para pagamento com cartao');
            }

            subscriptionData.creditCard = {
                holderName: member.creditCard.holderName,
                number: member.creditCard.number,
                expiryMonth: member.creditCard.expiryMonth,
                expiryYear: member.creditCard.expiryYear,
                cvv: member.creditCard.ccv
            };

            subscriptionData.creditCardHolderInfo = {
                name: member.name,
                email: member.email,
                document: member.cpf,
                postalCode: member.postalCode,
                addressNumber: member.addressNumber,
                addressComplement: member.addressComplement || null,
                phone: member.phone || null,
                mobilePhone: member.mobilePhone || null
            };

            subscriptionData.remoteIp = member.remoteIp;
        }

        const subscription = await gateway.createSubscription(subscriptionData);
        return { subscriptionId: subscription.id };
    }
}

class MemberService {

    constructor(
        private readonly _memberRepository: MemberRepository,
        private readonly _planRepository: PlanRepository,
        private readonly _gatewayConfigRepository?: IGatewayConfigRepository,
        private _memberGatewayAdapter: IMemberPaymentGateway = new MemberGatewayAdapter()
    ) {}

    // Para injeção de dependência em testes
    setMemberGatewayAdapter(adapter: IMemberPaymentGateway): void {
        this._memberGatewayAdapter = adapter;
    }

    async createMember(data: CreateMemberData, tenantGatewayApiKey?: string): Promise<Member> {
        // Verificar se plano existe e está ativo
        const plan = await this._planRepository.findById(data.planId, data.tenantId);
        if (!plan) {
            throw new NotFoundError('Plano nao encontrado');
        }
        if (!plan.isActive) {
            throw new ConflictError('Plano esta arquivado');
        }

        // Verificar email único por tenant
        const existingByEmail = await this._memberRepository.findByEmail(data.email, data.tenantId);
        if (existingByEmail) {
            throw new ConflictError('Email ja esta em uso neste tenant');
        }

        // Verificar CPF único por tenant
        const existingByCpf = await this._memberRepository.findByCpf(data.cpf, data.tenantId);
        if (existingByCpf) {
            throw new ConflictError('CPF ja esta em uso neste tenant');
        }

        // Verificar serialCatraca único por tenant (se informado)
        if (data.serialCatraca) {
            const existingBySerial = await this._memberRepository.findBySerialCatraca(data.serialCatraca, data.tenantId);
            if (existingBySerial) {
                throw new ConflictError('Serial da catraca ja esta em uso neste tenant');
            }
        }

        // Validações específicas para cartão de crédito
        if (data.paymentMethod === PaymentMethod.CREDIT_CARD) {
            if (!data.creditCard) {
                throw new ValidationError('Dados do cartao de credito sao obrigatorios');
            }
            if (!data.remoteIp) {
                throw new ValidationError('IP do cliente e obrigatorio para pagamento com cartao');
            }
            if (!data.postalCode || !data.addressNumber) {
                throw new ValidationError('CEP e numero do endereco sao obrigatorios para pagamento com cartao');
            }
        }

        // Criar membro no banco (sem dados do cartão)
        const member = await this._memberRepository.create(data);

        // Buscar configuração do gateway do tenant (prioriza parâmetro manual)
        let gateway: IPaymentGateway | null = null;

        if (tenantGatewayApiKey) {
            // API Key passada manualmente (compatibilidade com versão anterior)
            gateway = PaymentGatewayFactory.create({
                provider: 'ASAAS',
                apiKey: tenantGatewayApiKey,
                environment: 'SANDBOX'
            });
        } else if (this._gatewayConfigRepository) {
            // Buscar configuração do banco
            const gatewayConfig = await this._gatewayConfigRepository.findByTenantId(data.tenantId);
            if (gatewayConfig && gatewayConfig.isActive) {
                gateway = PaymentGatewayFactory.create({
                    provider: gatewayConfig.provider,
                    apiKey: gatewayConfig.apiKey,
                    environment: gatewayConfig.environment
                });
            }
        }

        // Integrar com gateway de pagamento se disponível
        if (gateway) {
            // Passo 1: criar customer e salvar ID imediatamente
            let memberWithCustomer: Member;
            try {
                const { customerId } = await this._memberGatewayAdapter.createCustomer(data, gateway);
                memberWithCustomer = await this._memberRepository.updateGatewayIds(
                    member.id, member.tenantId, customerId
                ) || member;
            } catch (error) {
                console.error('Erro ao criar customer no gateway:', error);
                return member;
            }

            // Passo 2: criar subscription usando o customerId já persistido
            try {
                const { subscriptionId } = await this._memberGatewayAdapter.createSubscription(
                    data, plan, memberWithCustomer.gatewayCustomerId!, gateway
                );
                return await this._memberRepository.updateGatewayIds(
                    member.id, member.tenantId, memberWithCustomer.gatewayCustomerId!, subscriptionId
                ) || memberWithCustomer;
            } catch (error) {
                console.error('Erro ao criar subscription no gateway (customerId ja salvo):', error);
                return memberWithCustomer;
            }
        }

        return member;
    }

    async getAllMembers(tenantId: string): Promise<Member[]> {
        return this._memberRepository.findAllActive(tenantId);
    }

    async getMemberById(id: string, tenantId: string): Promise<Member> {
        const member = await this._memberRepository.findById(id, tenantId);

        if (!member) {
            throw new NotFoundError('Membro nao encontrado');
        }

        return member;
    }

    async updateMember(id: string, tenantId: string, data: UpdateMemberData): Promise<Member> {
        const existingMember = await this._memberRepository.findById(id, tenantId);

        if (!existingMember) {
            throw new NotFoundError('Membro nao encontrado');
        }

        // Verificar se novo email é único (se estiver sendo alterado)
        if (data.email && data.email !== existingMember.email) {
            const memberWithSameEmail = await this._memberRepository.findByEmail(data.email, tenantId);
            if (memberWithSameEmail) {
                throw new ConflictError('Email ja esta em uso neste tenant');
            }
        }

        // Verificar se novo serialCatraca é único (se estiver sendo alterado)
        if (data.serialCatraca && data.serialCatraca !== existingMember.serialCatraca) {
            const memberWithSameSerial = await this._memberRepository.findBySerialCatraca(data.serialCatraca, tenantId);
            if (memberWithSameSerial) {
                throw new ConflictError('Serial da catraca ja esta em uso neste tenant');
            }
        }

        // Verificar se novo plano existe (se estiver sendo alterado)
        if (data.planId && data.planId !== existingMember.planId) {
            const plan = await this._planRepository.findById(data.planId, tenantId);
            if (!plan) {
                throw new NotFoundError('Plano nao encontrado');
            }
            if (!plan.isActive) {
                throw new ConflictError('Plano esta arquivado');
            }
        }

        // Validar status
        if (data.status) {
            const validStatuses = Object.values(MemberStatus);
            if (!validStatuses.includes(data.status)) {
                throw new ValidationError('Status invalido');
            }
        }

        const updatedMember = await this._memberRepository.update(id, tenantId, data);

        if (!updatedMember) {
            throw new NotFoundError('Membro nao encontrado');
        }

        return updatedMember;
    }

    async cancelMember(id: string, tenantId: string): Promise<Member> {
        const existingMember = await this._memberRepository.findById(id, tenantId);

        if (!existingMember) {
            throw new NotFoundError('Membro nao encontrado');
        }

        if (existingMember.status === MemberStatus.CANCELLED) {
            throw new ConflictError('Membro ja esta cancelado');
        }

        // Cancelar assinatura no gateway se existir
        if (existingMember.gatewaySubscriptionId && this._gatewayConfigRepository) {
            try {
                const gatewayConfig = await this._gatewayConfigRepository.findByTenantId(tenantId);
                if (gatewayConfig && gatewayConfig.isActive) {
                    const gateway = PaymentGatewayFactory.create({
                        provider: gatewayConfig.provider,
                        apiKey: gatewayConfig.apiKey,
                        environment: gatewayConfig.environment
                    });

                    await gateway.cancelSubscription(existingMember.gatewaySubscriptionId);
                }
            } catch (error) {
                console.error('Erro ao cancelar assinatura no gateway:', error);
                // Continua com o cancelamento local mesmo se falhar no gateway
            }
        }

        const cancelledMember = await this._memberRepository.cancel(id, tenantId);

        if (!cancelledMember) {
            throw new NotFoundError('Membro nao encontrado');
        }

        return cancelledMember;
    }

    async syncGateway(id: string, tenantId: string): Promise<Member & { alreadySynced?: boolean }> {
        const member = await this._memberRepository.findById(id, tenantId);
        if (!member) throw new NotFoundError('Membro nao encontrado');

        // Idempotência: customer e subscription já existem, nada a fazer
        if (member.gatewayCustomerId && member.gatewaySubscriptionId) {
            return { ...member, alreadySynced: true };
        }

        if (member.status === MemberStatus.CANCELLED) {
            throw new ConflictError('Nao e possivel sincronizar um membro cancelado');
        }

        if (!this._gatewayConfigRepository) {
            throw new ConflictError('Gateway nao configurado para este tenant');
        }

        const gatewayConfig = await this._gatewayConfigRepository.findByTenantId(tenantId);
        if (!gatewayConfig || !gatewayConfig.isActive) {
            throw new ConflictError('Gateway nao esta ativo para este tenant');
        }

        const plan = await this._planRepository.findById(member.planId, tenantId);
        if (!plan) throw new NotFoundError('Plano do membro nao encontrado');

        const gateway = PaymentGatewayFactory.create({
            provider: gatewayConfig.provider,
            apiKey: gatewayConfig.apiKey,
            environment: gatewayConfig.environment
        });

        try {
            // Sync parcial: customer já existe, apenas criar subscription
            if (member.gatewayCustomerId) {
                const { subscriptionId } = await this._memberGatewayAdapter.createSubscription(
                    member as any, plan, member.gatewayCustomerId, gateway
                );
                return await this._memberRepository.updateGatewayIds(
                    id, tenantId, member.gatewayCustomerId, subscriptionId
                ) || member;
            }

            // Sync completo: criar customer e persistir antes de tentar subscription
            const { customerId } = await this._memberGatewayAdapter.createCustomer(member as any, gateway);
            await this._memberRepository.updateGatewayIds(id, tenantId, customerId);

            const { subscriptionId } = await this._memberGatewayAdapter.createSubscription(
                member as any, plan, customerId, gateway
            );
            return await this._memberRepository.updateGatewayIds(id, tenantId, customerId, subscriptionId) || member;
        } catch (error) {
            console.error('Erro ao sincronizar membro com gateway:', error);
            throw new AppError('Gateway externo retornou erro ao sincronizar membro', 502);
        }
    }

    async getPendingGatewaySync(tenantId: string): Promise<Member[]> {
        return this._memberRepository.findPendingGatewaySync(tenantId);
    }
}

export default MemberService;
