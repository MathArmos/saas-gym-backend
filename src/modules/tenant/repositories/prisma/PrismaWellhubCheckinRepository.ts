import prisma from '../../../../database/prisma';
import { WellhubCheckin, CreateWellhubCheckin } from '../../models/WellhubCheckin';
import { WellhubCheckinStatus } from '../../models/enums';
import { IWellhubCheckinRepository, WellhubCheckinFilters } from '../IWellhubCheckinRepository';

class PrismaWellhubCheckinRepository implements IWellhubCheckinRepository {

    private mapToCheckin(data: any): WellhubCheckin {
        return {
            ...data,
            status: data.status as WellhubCheckinStatus
        };
    }

    async create(data: CreateWellhubCheckin): Promise<WellhubCheckin> {
        const createData: Record<string, unknown> = {
            tenantId: data.tenantId,
            wellhubUserId: data.wellhubUserId,
            wellhubGymId: data.wellhubGymId
        };
        if (data.productId) createData.productId = data.productId;
        if (data.productDescription) createData.productDescription = data.productDescription;

        const checkin = await prisma.wellhubCheckin.create({
            data: createData as any
        });

        return this.mapToCheckin(checkin);
    }

    async findById(id: string, tenantId: string): Promise<WellhubCheckin | null> {
        const checkin = await prisma.wellhubCheckin.findFirst({
            where: { id, tenantId }
        });

        return checkin ? this.mapToCheckin(checkin) : null;
    }

    async findAll(tenantId: string, filters?: WellhubCheckinFilters): Promise<WellhubCheckin[]> {
        const where: any = { tenantId };

        if (filters?.status) {
            where.status = filters.status;
        }

        if (filters?.wellhubUserId) {
            where.wellhubUserId = filters.wellhubUserId;
        }

        if (filters?.startDate) {
            where.createdAt = { ...where.createdAt, gte: filters.startDate };
        }

        if (filters?.endDate) {
            where.createdAt = { ...where.createdAt, lte: filters.endDate };
        }

        const checkins = await prisma.wellhubCheckin.findMany({ where });

        return checkins.map(c => this.mapToCheckin(c));
    }

    async markAsValidated(id: string, tenantId: string): Promise<WellhubCheckin | null> {
        const existing = await this.findById(id, tenantId);

        if (!existing) {
            return null;
        }

        const updated = await prisma.wellhubCheckin.update({
            where: { id },
            data: {
                status: WellhubCheckinStatus.VALIDATED,
                validatedAt: new Date()
            }
        });

        return this.mapToCheckin(updated);
    }

    async markAsFailed(id: string, tenantId: string, errorMessage: string): Promise<WellhubCheckin | null> {
        const existing = await this.findById(id, tenantId);

        if (!existing) {
            return null;
        }

        const updated = await prisma.wellhubCheckin.update({
            where: { id },
            data: {
                status: WellhubCheckinStatus.FAILED,
                errorMessage
            }
        });

        return this.mapToCheckin(updated);
    }
}

export default PrismaWellhubCheckinRepository;
