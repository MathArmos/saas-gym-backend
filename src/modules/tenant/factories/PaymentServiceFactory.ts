import InMemoryPaymentRepository from '../repositories/in-memory/InMemoryPaymentRepository';
import PrismaPaymentRepository from '../repositories/prisma/PrismaPaymentRepository';
import PrismaGatewayConfigRepository from '../repositories/PrismaGatewayConfigRepository';
import { getMemberRepository } from './MemberServiceFactory';
import PaymentService from '../services/PaymentService';
import { IPaymentRepository } from '../repositories/IPaymentRepository';
import { IGatewayConfigRepository } from '../repositories/IGatewayConfigRepository';
import { AsaasClient, AsaasPaymentGateway } from '../../../shared/integrations/asaas';
import { IPaymentGatewayOperations } from '../../../shared/integrations/interfaces';
import prisma from '../../../database/prisma';

let _paymentService: PaymentService | null = null;
let _paymentRepository: IPaymentRepository | null = null;
let _gatewayConfigRepository: IGatewayConfigRepository | null = null;
let _paymentGateway: IPaymentGatewayOperations | null = null;
let _useInMemory: boolean = false;

export const getPaymentRepository = (): IPaymentRepository => {
    if (!_paymentRepository) {
        _paymentRepository = _useInMemory
            ? new InMemoryPaymentRepository()
            : new PrismaPaymentRepository();
    }
    return _paymentRepository;
};

const getAsaasApiKey = (): string | null => {
    const apiKey = process.env.ASAAS_API_KEY;
    if (!apiKey || apiKey === 'your_api_key_here') {
        return null;
    }
    return apiKey;
};

export const getPaymentGateway = (): IPaymentGatewayOperations | null => {
    if (_paymentGateway) return _paymentGateway;
    if (_useInMemory) return null;

    if (!_paymentGateway) {
        const apiKey = getAsaasApiKey();
        if (!apiKey) {
            console.warn('ASAAS_API_KEY not configured - payment gateway features will be disabled');
            return null;
        }
        const asaasClient = new AsaasClient(apiKey);
        _paymentGateway = new AsaasPaymentGateway(asaasClient);
    }
    return _paymentGateway;
};

const getGatewayConfigRepository = (): IGatewayConfigRepository | undefined => {
    if (_useInMemory) return undefined;

    if (!_gatewayConfigRepository) {
        _gatewayConfigRepository = new PrismaGatewayConfigRepository(prisma);
    }
    return _gatewayConfigRepository;
};

export const getPaymentService = (): PaymentService => {
    if (!_paymentService) {
        const paymentRepository = getPaymentRepository();
        const memberRepository = _useInMemory ? undefined : getMemberRepository();
        const gatewayConfigRepository = getGatewayConfigRepository();
        const paymentGateway = getPaymentGateway();

        _paymentService = new PaymentService(
            paymentRepository,
            memberRepository,
            gatewayConfigRepository,
            paymentGateway || undefined
        );
    }
    return _paymentService;
};

// Test utilities
export const setPaymentRepository = (repository: IPaymentRepository): void => {
    _paymentRepository = repository;
    _paymentService = null;
};

export const setPaymentGateway = (gateway: IPaymentGatewayOperations | null): void => {
    _paymentGateway = gateway;
    _paymentService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _paymentRepository = null;
    _paymentService = null;
};

export const usePrismaRepository = (): void => {
    _useInMemory = false;
    _paymentRepository = null;
    _paymentService = null;
};

export const resetPaymentFactory = (): void => {
    _paymentService = null;
    _paymentRepository = null;
    _gatewayConfigRepository = null;
    _paymentGateway = null;
    _useInMemory = false;
};
