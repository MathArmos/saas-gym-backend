import { SaasAdmin, CreateSaasAdminData } from "../../../models/saas";
import { randomUUID } from 'crypto';
import { SaasRole } from '../../../models/saas/enums';

class InMemorySaasAdminRepository {
    private saasAdmins: SaasAdmin[] = [
        {
            id: '1eb50f7b-7b8f-401e-bdf3-e833bd40ed7c',
            email: 'admin@test.com',
            password: '123456',
            name: 'Admin Teste',
            role: SaasRole.SUPER_ADMIN,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        }
    ];
    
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

    async findById (id: string): Promise<SaasAdmin | null> {
        return this.saasAdmins.find(item => item.id === id) || null;
    }

    async findByEmail (email: string): Promise<SaasAdmin | null> {
        return this.saasAdmins.find(item => item.email === email) || null;
    }

    async update (id: string, data: Partial<SaasAdmin>): Promise<SaasAdmin | null> {
        const index = this.saasAdmins.findIndex(item => item.id === id);
        if (index === -1) {
            return null;
        }

        const updatedSaasAdmin = {
            ...this.saasAdmins[index],
            ...data,
            updatedAt: new Date()
        } as SaasAdmin;

        this.saasAdmins[index] = updatedSaasAdmin;

        return this.saasAdmins[index] ?? null;
    }   
    

}

export default InMemorySaasAdminRepository;