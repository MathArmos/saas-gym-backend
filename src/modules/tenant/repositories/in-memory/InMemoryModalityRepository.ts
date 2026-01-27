import { randomUUID } from 'crypto';
import { Modality, CreateModalityData, UpdateModalityData } from '../../models/Modality';

class InMemoryModalityRepository {
    private modalities: Modality[] = [];

    async create(data: CreateModalityData): Promise<Modality> {
        const modality: Modality = {
            id: randomUUID(),
            tenantId: data.tenantId,
            name: data.name,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.modalities.push(modality);
        return modality;
    }

    async findAll(tenantId: string): Promise<Modality[]> {
        return this.modalities.filter(m => m.tenantId === tenantId);
    }

    async findById(id: string, tenantId: string): Promise<Modality | null> {
        return this.modalities.find(m => m.id === id && m.tenantId === tenantId) || null;
    }

    async findByName(name: string, tenantId: string): Promise<Modality | null> {
        return this.modalities.find(m => m.name === name && m.tenantId === tenantId) || null;
    }

    async update(id: string, tenantId: string, data: UpdateModalityData): Promise<Modality | null> {
        const index = this.modalities.findIndex(m => m.id === id && m.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const currentModality = this.modalities[index]!;
        const updatedModality: Modality = {
            ...currentModality,
            name: data.name ?? currentModality.name,
            isActive: data.isActive ?? currentModality.isActive,
            updatedAt: new Date()
        };

        this.modalities[index] = updatedModality;
        return updatedModality;
    }

    async archive(id: string, tenantId: string): Promise<Modality | null> {
        return this.update(id, tenantId, { isActive: false });
    }

    // Utility method for tests
    clear(): void {
        this.modalities = [];
    }
}

export default InMemoryModalityRepository;
