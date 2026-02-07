import prisma from '../../../../database/prisma';
import { WellhubUser, CreateWellhubUser, UpdateWellhubUser } from '../../models/WellhubUser';
import { IWellhubUserRepository } from '../IWellhubUserRepository';

class PrismaWellhubUserRepository implements IWellhubUserRepository {

    async findByWellhubId(wellhubId: string, tenantId: string): Promise<WellhubUser | null> {
        const user = await prisma.wellhubUser.findUnique({
            where: {
                tenantId_wellhubId: { tenantId, wellhubId }
            }
        });

        return user;
    }

    async findById(id: string, tenantId: string): Promise<WellhubUser | null> {
        const user = await prisma.wellhubUser.findFirst({
            where: { id, tenantId }
        });

        return user;
    }

    async findAll(tenantId: string): Promise<WellhubUser[]> {
        return prisma.wellhubUser.findMany({
            where: { tenantId }
        });
    }

    async create(data: CreateWellhubUser): Promise<WellhubUser> {
        const createData: Record<string, unknown> = {
            tenantId: data.tenantId,
            wellhubId: data.wellhubId,
            firstName: data.firstName,
            lastName: data.lastName
        };
        if (data.email) createData.email = data.email;
        if (data.phone) createData.phone = data.phone;

        return prisma.wellhubUser.create({
            data: createData as any
        });
    }

    async update(id: string, tenantId: string, data: UpdateWellhubUser): Promise<WellhubUser | null> {
        const existing = await this.findById(id, tenantId);

        if (!existing) {
            return null;
        }

        const updateData: Record<string, unknown> = {};
        if (data.firstName !== undefined) updateData.firstName = data.firstName;
        if (data.lastName !== undefined) updateData.lastName = data.lastName;
        if (data.email !== undefined) updateData.email = data.email;
        if (data.phone !== undefined) updateData.phone = data.phone;

        return prisma.wellhubUser.update({
            where: { id },
            data: updateData
        });
    }
}

export default PrismaWellhubUserRepository;
