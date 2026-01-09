import { ICreateTenant } from "../../controllers/schemas/saas/TenantSchema";
import { UpdateTenantData } from "../../models/saas/Tenant";
import InMemoryTenantRepository from "../../repositories/in-memory/saas/InMemoryTenantRepository";

class TenantService {
    
    constructor(
        private readonly _inMemoryTenantRepository: InMemoryTenantRepository) {}

    async createTenant(data: ICreateTenant) {

        const existingCnpj = await this._inMemoryTenantRepository.findByCnpj(data.cnpj);

        if (existingCnpj) {
            throw new Error('CNPJ já cadastrado');
        }

        const existingEmail = await this._inMemoryTenantRepository.findByEmail(data.email);

        if (existingEmail) {
            throw new Error('Email já cadastrado');
        }

        const existingSlug = await this._inMemoryTenantRepository.findBySlug(data.slug);        
        
        if (existingSlug) {
            throw new Error('Slug já cadastrado');
        }

        const createdTenant = await this._inMemoryTenantRepository.create(data);

        return createdTenant;
    }

    async getAllTenants() {
        const tenants = await this._inMemoryTenantRepository.findAll();
        return tenants.filter(item => item.isActive);
    }

    async getTenantById(id: string) {
        const tenant = await this._inMemoryTenantRepository.findById(id);
        
        if (!tenant) {
            throw new Error('Tenant não encontrado');
        }
        
        return tenant;
    }

    async updateTenant(id: string, data: UpdateTenantData) {
        const existingTenant = await this._inMemoryTenantRepository.findById(id);
        
        if (!existingTenant) {
            throw new Error('Tenant não encontrado');
        }
        
        if (data.email && data.email !== existingTenant.email) {
            const emailExists = await this._inMemoryTenantRepository.findByEmail(data.email);
            if (emailExists) {
                throw new Error('Email já cadastrado');
            }
        }
        
        if (data.slug && data.slug !== existingTenant.slug) {
            const slugExists = await this._inMemoryTenantRepository.findBySlug(data.slug);
            if (slugExists) {
                throw new Error('Slug já cadastrado');
            }
        }
        
        const updatedTenant = await this._inMemoryTenantRepository.update(id, data);
        return updatedTenant;
    }

    async archiveTenant(id: string) {
        const existingTenant = await this._inMemoryTenantRepository.findById(id);
        
        if (!existingTenant) {
            throw new Error('Tenant não encontrado');
        }
        
        if (!existingTenant.isActive) {
            throw new Error('Tenant já está arquivado');
        }
        
        const archivedTenant = await this._inMemoryTenantRepository.update(id, { 
            isActive: false 
        });
        
        return archivedTenant;
    }
}

export default TenantService;