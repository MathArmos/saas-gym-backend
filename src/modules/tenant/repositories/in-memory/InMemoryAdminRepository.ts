import { randomUUID } from 'crypto';
import { Admin, CreateAdminData, UpdateAdminData } from '../../models/Admin';
import { TenantRole } from '../../models/enums';

class InMemoryAdminRepository {
    private admins: Admin[] = [];

    async create(data: CreateAdminData): Promise<Admin> {
        const admin: Admin = {
            id: randomUUID(),
            tenantId: data.tenantId,
            cpf: data.cpf || null,
            email: data.email,
            password: data.password,
            name: data.name,
            phone: data.phone,
            role: data.role || TenantRole.ADMIN,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.admins.push(admin);
        return admin;
    }

    async findAll(tenantId: string): Promise<Admin[]> {
        return this.admins.filter(a => a.tenantId === tenantId);
    }

    async findById(id: string, tenantId: string): Promise<Admin | null> {
        return this.admins.find(a => a.id === id && a.tenantId === tenantId) || null;
    }

    async findByEmail(email: string, tenantId: string): Promise<Admin | null> {
        return this.admins.find(a => a.email === email && a.tenantId === tenantId) || null;
    }

    async findByCpf(cpf: string, tenantId: string): Promise<Admin | null> {
        return this.admins.find(a => a.cpf === cpf && a.tenantId === tenantId) || null;
    }

    async update(id: string, tenantId: string, data: UpdateAdminData): Promise<Admin | null> {
        const index = this.admins.findIndex(a => a.id === id && a.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const currentAdmin = this.admins[index]!;
        const updatedAdmin: Admin = {
            ...currentAdmin,
            email: data.email ?? currentAdmin.email,
            password: data.password ?? currentAdmin.password,
            name: data.name ?? currentAdmin.name,
            phone: data.phone ?? currentAdmin.phone,
            cpf: data.cpf !== undefined ? (data.cpf || null) : currentAdmin.cpf,
            role: data.role ?? currentAdmin.role,
            isActive: data.isActive ?? currentAdmin.isActive,
            updatedAt: new Date()
        };

        this.admins[index] = updatedAdmin;
        return updatedAdmin;
    }

    async archive(id: string, tenantId: string): Promise<Admin | null> {
        return this.update(id, tenantId, { isActive: false });
    }

    // Utility method for tests
    clear(): void {
        this.admins = [];
    }
}

export default InMemoryAdminRepository;
