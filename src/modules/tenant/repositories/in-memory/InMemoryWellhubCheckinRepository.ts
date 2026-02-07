import { randomUUID } from 'crypto';
import { WellhubCheckin, CreateWellhubCheckin } from '../../models/WellhubCheckin';
import { WellhubCheckinStatus } from '../../models/enums';
import { IWellhubCheckinRepository, WellhubCheckinFilters } from '../IWellhubCheckinRepository';

class InMemoryWellhubCheckinRepository implements IWellhubCheckinRepository {
    private checkins: WellhubCheckin[] = [];

    async create(data: CreateWellhubCheckin): Promise<WellhubCheckin> {
        const checkin: WellhubCheckin = {
            id: randomUUID(),
            tenantId: data.tenantId,
            wellhubUserId: data.wellhubUserId,
            wellhubGymId: data.wellhubGymId,
            productId: data.productId ?? null,
            productDescription: data.productDescription ?? null,
            status: WellhubCheckinStatus.PENDING,
            errorMessage: null,
            webhookReceivedAt: new Date(),
            validatedAt: null,
            createdAt: new Date()
        };

        this.checkins.push(checkin);
        return checkin;
    }

    async findById(id: string, tenantId: string): Promise<WellhubCheckin | null> {
        return this.checkins.find(c => c.id === id && c.tenantId === tenantId) || null;
    }

    async findAll(tenantId: string, filters?: WellhubCheckinFilters): Promise<WellhubCheckin[]> {
        let results = this.checkins.filter(c => c.tenantId === tenantId);

        if (filters?.status) {
            results = results.filter(c => c.status === filters.status);
        }

        if (filters?.wellhubUserId) {
            results = results.filter(c => c.wellhubUserId === filters.wellhubUserId);
        }

        if (filters?.startDate) {
            results = results.filter(c => c.createdAt >= filters.startDate!);
        }

        if (filters?.endDate) {
            results = results.filter(c => c.createdAt <= filters.endDate!);
        }

        return results;
    }

    async markAsValidated(id: string, tenantId: string): Promise<WellhubCheckin | null> {
        const index = this.checkins.findIndex(c => c.id === id && c.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const current = this.checkins[index]!;
        const updated: WellhubCheckin = {
            ...current,
            status: WellhubCheckinStatus.VALIDATED,
            validatedAt: new Date()
        };

        this.checkins[index] = updated;
        return updated;
    }

    async markAsFailed(id: string, tenantId: string, errorMessage: string): Promise<WellhubCheckin | null> {
        const index = this.checkins.findIndex(c => c.id === id && c.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const current = this.checkins[index]!;
        const updated: WellhubCheckin = {
            ...current,
            status: WellhubCheckinStatus.FAILED,
            errorMessage
        };

        this.checkins[index] = updated;
        return updated;
    }

    clear(): void {
        this.checkins = [];
    }
}

export default InMemoryWellhubCheckinRepository;
