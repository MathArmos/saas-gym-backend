import { PrismaClient } from '@prisma/client';
import InMemoryMemberRepository from '../repositories/in-memory/InMemoryMemberRepository';
import PrismaMemberRepository from '../repositories/prisma/PrismaMemberRepository';
import InMemoryPlanRepository from '../repositories/in-memory/InMemoryPlanRepository';
import PrismaPlanRepository from '../repositories/prisma/PrismaPlanRepository';
import PrismaGatewayConfigRepository from '../repositories/PrismaGatewayConfigRepository';
import { IGatewayConfigRepository } from '../repositories/IGatewayConfigRepository';
import MemberService, { IMemberPaymentGateway } from '../services/MemberService';
import { getPlanRepository } from './PlanServiceFactory';

const prisma = new PrismaClient();

let _memberService: MemberService | null = null;
let _memberRepository: PrismaMemberRepository | InMemoryMemberRepository | null = null;
let _planRepository: PrismaPlanRepository | InMemoryPlanRepository | null = null;
let _gatewayConfigRepository: PrismaGatewayConfigRepository | null = null;
let _overrideGatewayConfigRepository: IGatewayConfigRepository | null = null;
let _memberGatewayAdapter: IMemberPaymentGateway | null = null;
let _useInMemory: boolean = false;

export const getMemberRepository = (): PrismaMemberRepository | InMemoryMemberRepository => {
    if (!_memberRepository) {
        _memberRepository = _useInMemory
            ? new InMemoryMemberRepository()
            : new PrismaMemberRepository();
    }
    return _memberRepository;
};

export const getGatewayConfigRepository = (): PrismaGatewayConfigRepository => {
    if (!_gatewayConfigRepository) {
        _gatewayConfigRepository = new PrismaGatewayConfigRepository(prisma);
    }
    return _gatewayConfigRepository;
};

export const getMemberService = (): MemberService => {
    if (!_memberService) {
        const memberRepository = getMemberRepository();
        const planRepository = _planRepository || getPlanRepository();
        const gatewayConfigRepository = _overrideGatewayConfigRepository
            ?? (_useInMemory ? undefined : getGatewayConfigRepository());

        _memberService = new MemberService(
            memberRepository,
            planRepository,
            gatewayConfigRepository
        );

        // Se um adapter personalizado foi configurado, usa ele
        if (_memberGatewayAdapter) {
            _memberService.setMemberGatewayAdapter(_memberGatewayAdapter);
        }
    }
    return _memberService;
};

// Test utilities
export const setMemberRepository = (repository: PrismaMemberRepository | InMemoryMemberRepository): void => {
    _memberRepository = repository;
    _memberService = null;
};

export const setPlanRepository = (repository: PrismaPlanRepository | InMemoryPlanRepository): void => {
    _planRepository = repository;
    _memberService = null;
};

export const setGatewayConfigRepository = (repository: IGatewayConfigRepository | null): void => {
    _overrideGatewayConfigRepository = repository;
    _memberService = null;
};

export const setMemberGatewayAdapter = (adapter: IMemberPaymentGateway): void => {
    _memberGatewayAdapter = adapter;
    if (_memberService) {
        _memberService.setMemberGatewayAdapter(adapter);
    }
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _memberRepository = null;
    _memberService = null;
};

export const usePrismaRepository = (): void => {
    _useInMemory = false;
    _memberRepository = null;
    _memberService = null;
};

export const resetMemberFactory = (): void => {
    _memberService = null;
    _memberRepository = null;
    _planRepository = null;
    _gatewayConfigRepository = null;
    _overrideGatewayConfigRepository = null;
    _memberGatewayAdapter = null;
    _useInMemory = false;
};
