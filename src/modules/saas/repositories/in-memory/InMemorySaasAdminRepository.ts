import { randomUUID } from 'crypto';
import bcrypt from 'bcrypt';
import { SaasRole, SaasAdmin, CreateSaasAdminData, UpdateSaasAdminData } from '../../models';

class InMemorySaasAdminRepository {
    private saasAdmins: SaasAdmin[] = [];

    constructor() {
        // Initialize with hashed password
        // Using synchronous hash to avoid async constructor
        const hashedPassword = bcrypt.hashSync('TestPassword123!', 10);

        this.saasAdmins.push({
            id: '1eb50f7b-7b8f-401e-bdf3-e833bd40ed7c',
            email: 'admin@test.com',
            password: hashedPassword,
            name: 'Admin Teste',
            role: SaasRole.SUPER_ADMIN,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        });
    }

    async create(data: CreateSaasAdminData): Promise<SaasAdmin> {
        const saasAdmin: SaasAdmin = {
            id: randomUUID(),
            name: data.name,
            email: data.email,
            password: data.password,
            role: data.role,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.saasAdmins.push(saasAdmin);
        return saasAdmin;
    }

    async findAll(): Promise<SaasAdmin[]> {
        return this.saasAdmins;
    }

    async findById(id: string): Promise<SaasAdmin | null> {
        return this.saasAdmins.find(item => item.id === id) || null;
    }

    async findByEmail(email: string): Promise<SaasAdmin | null> {
        return this.saasAdmins.find(item => item.email === email) || null;
    }

    async update(id: string, data: UpdateSaasAdminData): Promise<SaasAdmin | null> {
        const index = this.saasAdmins.findIndex(item => item.id === id);
        if (index === -1) {
            return null;
        }

        const currentAdmin = this.saasAdmins[index]!;
        const updatedSaasAdmin: SaasAdmin = {
            id: currentAdmin.id,
            email: data.email ?? currentAdmin.email,
            password: data.password ?? currentAdmin.password,
            name: data.name ?? currentAdmin.name,
            role: data.role ?? currentAdmin.role,
            isActive: data.isActive ?? currentAdmin.isActive,
            createdAt: currentAdmin.createdAt,
            updatedAt: new Date()
        };

        this.saasAdmins[index] = updatedSaasAdmin;
        return updatedSaasAdmin;
    }
}

export default InMemorySaasAdminRepository;
