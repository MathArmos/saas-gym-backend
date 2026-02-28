import prisma from '../../../../database/prisma';
import { Member, CreateMemberData, UpdateMemberData } from '../../models/Member';
import { Gender, MemberStatus, PaymentMethod } from '../../models/enums';

class PrismaMemberRepository {

    private mapToMember(data: any): Member {
        return {
            ...data,
            gender: data.gender as Gender | null,
            status: data.status as MemberStatus,
            paymentMethod: data.paymentMethod as PaymentMethod
        };
    }

    async create(data: CreateMemberData): Promise<Member> {
        const member = await prisma.member.create({
            data: {
                tenantId: data.tenantId,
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
                paymentMethod: data.paymentMethod,
                serialCatraca: data.serialCatraca || null,
                membershipStartsAt: data.membershipStartsAt || null,
                createdByUserId: data.createdByUserId || null
            }
        });

        return this.mapToMember(member);
    }

    async findAll(tenantId: string): Promise<Member[]> {
        const members = await prisma.member.findMany({
            where: { tenantId }
        });

        return members.map(m => this.mapToMember(m));
    }

    async findAllActive(tenantId: string): Promise<Member[]> {
        const members = await prisma.member.findMany({
            where: {
                tenantId,
                status: {
                    not: MemberStatus.CANCELLED
                }
            }
        });

        return members.map(m => this.mapToMember(m));
    }

    async findById(id: string, tenantId: string): Promise<Member | null> {
        const member = await prisma.member.findFirst({
            where: {
                id,
                tenantId
            }
        });

        return member ? this.mapToMember(member) : null;
    }

    async findByEmail(email: string, tenantId: string): Promise<Member | null> {
        const member = await prisma.member.findFirst({
            where: {
                email,
                tenantId
            }
        });

        return member ? this.mapToMember(member) : null;
    }

    async findByCpf(cpf: string, tenantId: string): Promise<Member | null> {
        const member = await prisma.member.findFirst({
            where: {
                cpf,
                tenantId
            }
        });

        return member ? this.mapToMember(member) : null;
    }

    async findBySerialCatraca(serialCatraca: string, tenantId: string): Promise<Member | null> {
        const member = await prisma.member.findFirst({
            where: {
                serialCatraca,
                tenantId
            }
        });

        return member ? this.mapToMember(member) : null;
    }

    async findByGatewayCustomerId(gatewayCustomerId: string, tenantId: string): Promise<Member | null> {
        const member = await prisma.member.findFirst({
            where: {
                gatewayCustomerId,
                tenantId
            }
        });

        return member ? this.mapToMember(member) : null;
    }

    async update(id: string, tenantId: string, data: UpdateMemberData): Promise<Member | null> {
        const existingMember = await this.findById(id, tenantId);

        if (!existingMember) {
            return null;
        }

        const updateData: Record<string, unknown> = {};
        if (data.name !== undefined) updateData.name = data.name;
        if (data.gender !== undefined) updateData.gender = data.gender;
        if (data.address !== undefined) updateData.address = data.address || null;
        if (data.addressNumber !== undefined) updateData.addressNumber = data.addressNumber || null;
        if (data.addressComplement !== undefined) updateData.addressComplement = data.addressComplement || null;
        if (data.postalCode !== undefined) updateData.postalCode = data.postalCode || null;
        if (data.phone !== undefined) updateData.phone = data.phone;
        if (data.mobilePhone !== undefined) updateData.mobilePhone = data.mobilePhone || null;
        if (data.email !== undefined) updateData.email = data.email;
        if (data.planId !== undefined) updateData.planId = data.planId;
        if (data.paymentMethod !== undefined) updateData.paymentMethod = data.paymentMethod;
        if (data.serialCatraca !== undefined) updateData.serialCatraca = data.serialCatraca || null;
        if (data.membershipStartsAt !== undefined) updateData.membershipStartsAt = data.membershipStartsAt;
        if (data.membershipExpiresAt !== undefined) updateData.membershipExpiresAt = data.membershipExpiresAt;
        if (data.status !== undefined) updateData.status = data.status;

        const updatedMember = await prisma.member.update({
            where: { id },
            data: updateData
        });

        return this.mapToMember(updatedMember);
    }

    async updateGatewayIds(id: string, tenantId: string, gatewayCustomerId: string, gatewaySubscriptionId?: string): Promise<Member | null> {
        const existingMember = await this.findById(id, tenantId);

        if (!existingMember) {
            return null;
        }

        const data: Record<string, unknown> = { gatewayCustomerId };
        if (gatewaySubscriptionId !== undefined) {
            data.gatewaySubscriptionId = gatewaySubscriptionId;
        }

        const updatedMember = await prisma.member.update({
            where: { id },
            data
        });

        return this.mapToMember(updatedMember);
    }

    async findPendingGatewaySync(tenantId: string): Promise<Member[]> {
        const members = await prisma.member.findMany({
            where: {
                tenantId,
                status: MemberStatus.ACTIVE,
                OR: [
                    { gatewayCustomerId: null },
                    { gatewaySubscriptionId: null }
                ]
            },
            orderBy: { createdAt: 'asc' }
        });
        return members.map(m => this.mapToMember(m));
    }

    async cancel(id: string, tenantId: string): Promise<Member | null> {
        return this.update(id, tenantId, { status: MemberStatus.CANCELLED });
    }
}

export default PrismaMemberRepository;
