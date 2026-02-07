import prisma from '../../../../database/prisma';
import { WellhubGymConfig, CreateWellhubGymConfig, UpdateWellhubGymConfig } from '../../models/WellhubGymConfig';
import { IWellhubGymConfigRepository } from '../IWellhubGymConfigRepository';

class PrismaWellhubGymConfigRepository implements IWellhubGymConfigRepository {

    async create(data: CreateWellhubGymConfig): Promise<WellhubGymConfig> {
        const createData: Record<string, unknown> = {
            tenantId: data.tenantId,
            wellhubGymId: data.wellhubGymId
        };
        if (data.webhookSecret) createData.webhookSecret = data.webhookSecret;
        if (data.authToken) createData.authToken = data.authToken;

        return prisma.wellhubGymConfig.create({
            data: createData as any
        });
    }

    async findByTenantId(tenantId: string): Promise<WellhubGymConfig | null> {
        return prisma.wellhubGymConfig.findUnique({
            where: { tenantId }
        });
    }

    async findByWellhubGymId(wellhubGymId: number): Promise<WellhubGymConfig | null> {
        return prisma.wellhubGymConfig.findUnique({
            where: { wellhubGymId }
        });
    }

    async update(tenantId: string, data: UpdateWellhubGymConfig): Promise<WellhubGymConfig | null> {
        const existing = await this.findByTenantId(tenantId);

        if (!existing) {
            return null;
        }

        const updateData: Record<string, unknown> = {};
        if (data.wellhubGymId !== undefined) updateData.wellhubGymId = data.wellhubGymId;
        if (data.webhookSecret !== undefined) updateData.webhookSecret = data.webhookSecret;
        if (data.authToken !== undefined) updateData.authToken = data.authToken;
        if (data.isActive !== undefined) updateData.isActive = data.isActive;

        return prisma.wellhubGymConfig.update({
            where: { tenantId },
            data: updateData
        });
    }
}

export default PrismaWellhubGymConfigRepository;
