import { randomUUID } from 'crypto';
import { Member, CreateMemberData, UpdateMemberData } from '../../models/Member';
import { MemberStatus } from '../../models/enums';

class InMemoryMemberRepository {
    private members: Member[] = [];

    async create(data: CreateMemberData): Promise<Member> {
        const member: Member = {
            id: randomUUID(),
            tenantId: data.tenantId,
            serialCatraca: data.serialCatraca || null,
            name: data.name,
            cpf: data.cpf,
            birthDate: data.birthDate,
            gender: data.gender || null,
            address: data.address || null,
            addressNumber: data.addressNumber || null,
            addressComplement: data.addressComplement || null,
            postalCode: data.postalCode || null,
            phone: data.phone,
            mobilePhone: data.mobilePhone || null,
            email: data.email,
            planId: data.planId,
            enrollmentDate: new Date(),
            membershipStartsAt: data.membershipStartsAt || null,
            membershipExpiresAt: null,
            status: MemberStatus.PENDING,
            paymentMethod: data.paymentMethod,
            gatewayCustomerId: null,
            gatewaySubscriptionId: null,
            createdByUserId: data.createdByUserId || null,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.members.push(member);
        return member;
    }

    async findAll(tenantId: string): Promise<Member[]> {
        return this.members.filter(m => m.tenantId === tenantId);
    }

    async findAllActive(tenantId: string): Promise<Member[]> {
        return this.members.filter(m =>
            m.tenantId === tenantId &&
            m.status !== MemberStatus.CANCELLED
        );
    }

    async findById(id: string, tenantId: string): Promise<Member | null> {
        return this.members.find(m => m.id === id && m.tenantId === tenantId) || null;
    }

    async findByEmail(email: string, tenantId: string): Promise<Member | null> {
        return this.members.find(m => m.email === email && m.tenantId === tenantId) || null;
    }

    async findByCpf(cpf: string, tenantId: string): Promise<Member | null> {
        return this.members.find(m => m.cpf === cpf && m.tenantId === tenantId) || null;
    }

    async findBySerialCatraca(serialCatraca: string, tenantId: string): Promise<Member | null> {
        return this.members.find(m => m.serialCatraca === serialCatraca && m.tenantId === tenantId) || null;
    }

    async findByGatewayCustomerId(gatewayCustomerId: string, tenantId: string): Promise<Member | null> {
        return this.members.find(m => m.gatewayCustomerId === gatewayCustomerId && m.tenantId === tenantId) || null;
    }

    async update(id: string, tenantId: string, data: UpdateMemberData): Promise<Member | null> {
        const index = this.members.findIndex(m => m.id === id && m.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const currentMember = this.members[index]!;
        const updatedMember: Member = {
            id: currentMember.id,
            tenantId: currentMember.tenantId,
            cpf: currentMember.cpf,
            enrollmentDate: currentMember.enrollmentDate,
            gatewayCustomerId: currentMember.gatewayCustomerId,
            gatewaySubscriptionId: currentMember.gatewaySubscriptionId,
            createdByUserId: currentMember.createdByUserId,
            createdAt: currentMember.createdAt,
            name: data.name ?? currentMember.name,
            gender: data.gender !== undefined ? data.gender : currentMember.gender,
            address: data.address !== undefined ? (data.address || null) : currentMember.address,
            addressNumber: data.addressNumber !== undefined ? (data.addressNumber || null) : currentMember.addressNumber,
            addressComplement: data.addressComplement !== undefined ? (data.addressComplement || null) : currentMember.addressComplement,
            postalCode: data.postalCode !== undefined ? (data.postalCode || null) : currentMember.postalCode,
            phone: data.phone ?? currentMember.phone,
            mobilePhone: data.mobilePhone !== undefined ? (data.mobilePhone || null) : currentMember.mobilePhone,
            email: data.email ?? currentMember.email,
            planId: data.planId ?? currentMember.planId,
            paymentMethod: data.paymentMethod ?? currentMember.paymentMethod,
            serialCatraca: data.serialCatraca !== undefined ? (data.serialCatraca || null) : currentMember.serialCatraca,
            membershipStartsAt: data.membershipStartsAt !== undefined ? data.membershipStartsAt : currentMember.membershipStartsAt,
            membershipExpiresAt: data.membershipExpiresAt !== undefined ? data.membershipExpiresAt : currentMember.membershipExpiresAt,
            status: data.status ?? currentMember.status,
            birthDate: currentMember.birthDate,
            updatedAt: new Date()
        };

        this.members[index] = updatedMember;
        return updatedMember;
    }

    async updateGatewayIds(id: string, tenantId: string, gatewayCustomerId: string, gatewaySubscriptionId?: string): Promise<Member | null> {
        const index = this.members.findIndex(m => m.id === id && m.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const currentMember = this.members[index]!;
        currentMember.gatewayCustomerId = gatewayCustomerId;
        if (gatewaySubscriptionId !== undefined) {
            currentMember.gatewaySubscriptionId = gatewaySubscriptionId;
        }
        currentMember.updatedAt = new Date();

        return currentMember;
    }

    async findPendingGatewaySync(tenantId: string): Promise<Member[]> {
        return this.members.filter(
            m => m.tenantId === tenantId
              && m.status === MemberStatus.ACTIVE
              && (m.gatewayCustomerId === null || m.gatewaySubscriptionId === null)
        );
    }

    async cancel(id: string, tenantId: string): Promise<Member | null> {
        return this.update(id, tenantId, { status: MemberStatus.CANCELLED });
    }

    // Utility method for tests
    clear(): void {
        this.members = [];
    }
}

export default InMemoryMemberRepository;
