import prisma from '../../../../database/prisma';
import { Modality, CreateModalityData, UpdateModalityData } from '../../models/Modality';

class PrismaModalityRepository {

    async create(data: CreateModalityData): Promise<Modality> {
        const modality = await prisma.modality.create({
            data: {
                tenantId: data.tenantId,
                name: data.name
            }
        });

        return modality;
    }

    async findAll(tenantId: string): Promise<Modality[]> {
        const modalities = await prisma.modality.findMany({
            where: { tenantId }
        });

        return modalities;
    }

    async findById(id: string, tenantId: string): Promise<Modality | null> {
        const modality = await prisma.modality.findFirst({
            where: {
                id,
                tenantId
            }
        });

        return modality;
    }

    async findByName(name: string, tenantId: string): Promise<Modality | null> {
        const modality = await prisma.modality.findFirst({
            where: {
                name,
                tenantId
            }
        });

        return modality;
    }

    async update(id: string, tenantId: string, data: UpdateModalityData): Promise<Modality | null> {
        const existingModality = await this.findById(id, tenantId);

        if (!existingModality) {
            return null;
        }

        const updateData: Record<string, unknown> = {};
        if (data.name !== undefined) updateData.name = data.name;
        if (data.isActive !== undefined) updateData.isActive = data.isActive;

        const updatedModality = await prisma.modality.update({
            where: { id },
            data: updateData
        });

        return updatedModality;
    }

    async archive(id: string, tenantId: string): Promise<Modality | null> {
        return this.update(id, tenantId, { isActive: false });
    }
}

export default PrismaModalityRepository;
