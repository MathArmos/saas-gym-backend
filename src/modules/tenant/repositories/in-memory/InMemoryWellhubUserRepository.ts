import { randomUUID } from 'crypto';
import { WellhubUser, CreateWellhubUser, UpdateWellhubUser } from '../../models/WellhubUser';
import { IWellhubUserRepository } from '../IWellhubUserRepository';

class InMemoryWellhubUserRepository implements IWellhubUserRepository {
    private users: WellhubUser[] = [];

    async findByWellhubId(wellhubId: string, tenantId: string): Promise<WellhubUser | null> {
        return this.users.find(u => u.wellhubId === wellhubId && u.tenantId === tenantId) || null;
    }

    async findById(id: string, tenantId: string): Promise<WellhubUser | null> {
        return this.users.find(u => u.id === id && u.tenantId === tenantId) || null;
    }

    async findAll(tenantId: string): Promise<WellhubUser[]> {
        return this.users.filter(u => u.tenantId === tenantId);
    }

    async create(data: CreateWellhubUser): Promise<WellhubUser> {
        const user: WellhubUser = {
            id: randomUUID(),
            tenantId: data.tenantId,
            wellhubId: data.wellhubId,
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email || null,
            phone: data.phone || null,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.users.push(user);
        return user;
    }

    async update(id: string, tenantId: string, data: UpdateWellhubUser): Promise<WellhubUser | null> {
        const index = this.users.findIndex(u => u.id === id && u.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const current = this.users[index]!;
        const updated: WellhubUser = {
            ...current,
            firstName: data.firstName ?? current.firstName,
            lastName: data.lastName ?? current.lastName,
            email: data.email !== undefined ? (data.email || null) : current.email,
            phone: data.phone !== undefined ? (data.phone || null) : current.phone,
            updatedAt: new Date()
        };

        this.users[index] = updated;
        return updated;
    }

    clear(): void {
        this.users = [];
    }
}

export default InMemoryWellhubUserRepository;
