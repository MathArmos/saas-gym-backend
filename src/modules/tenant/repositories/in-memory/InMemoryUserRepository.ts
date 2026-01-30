import { randomUUID } from 'crypto';
import { User, CreateUserData, UpdateUserData } from '../../models/User';
import { TenantRole } from '../../models/enums';

class InMemoryUserRepository {
    private users: User[] = [];

    async create(data: CreateUserData): Promise<User> {
        const user: User = {
            id: randomUUID(),
            tenantId: data.tenantId,
            cpf: data.cpf ?? null,
            email: data.email,
            password: data.password,
            name: data.name,
            phone: data.phone,
            role: data.role || TenantRole.RECEPTIONIST,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.users.push(user);
        return user;
    }

    async findAll(tenantId: string): Promise<User[]> {
        return this.users.filter(u => u.tenantId === tenantId);
    }

    async findById(id: string, tenantId: string): Promise<User | null> {
        return this.users.find(u => u.id === id && u.tenantId === tenantId) || null;
    }

    async findByEmail(email: string, tenantId: string): Promise<User | null> {
        return this.users.find(u => u.email === email && u.tenantId === tenantId) || null;
    }

    async findByCpf(cpf: string, tenantId: string): Promise<User | null> {
        return this.users.find(u => u.cpf === cpf && u.tenantId === tenantId) || null;
    }

    async update(id: string, tenantId: string, data: UpdateUserData): Promise<User | null> {
        const index = this.users.findIndex(u => u.id === id && u.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const currentUser = this.users[index]!;
        const updatedUser: User = {
            ...currentUser,
            email: data.email ?? currentUser.email,
            password: data.password ?? currentUser.password,
            name: data.name ?? currentUser.name,
            phone: data.phone ?? currentUser.phone,
            cpf: data.cpf !== undefined ? (data.cpf ?? null) : currentUser.cpf,
            role: data.role ?? currentUser.role,
            isActive: data.isActive ?? currentUser.isActive,
            updatedAt: new Date()
        };

        this.users[index] = updatedUser;
        return updatedUser;
    }

    async archive(id: string, tenantId: string): Promise<User | null> {
        return this.update(id, tenantId, { isActive: false });
    }

    // Utility method for tests
    clear(): void {
        this.users = [];
    }
}

export default InMemoryUserRepository;
