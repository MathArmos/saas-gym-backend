import { SaasAdmin, CreateSaasAdminData } from "../../../models/saas";
import { randomUUID } from 'crypto';

class InMemorySaasAdminRepository {
    private saasAdmins: SaasAdmin[] = [];
    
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

    async findById (id: string): Promise<SaasAdmin | null> {
        return this.saasAdmins.find(item => item.id === id) || null;
    }

    async findByEmail (email: string): Promise<SaasAdmin | null> {
        return this.saasAdmins.find(item => item.email === email) || null;
    }

    

}

export default InMemorySaasAdminRepository;