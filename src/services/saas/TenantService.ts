import { ICreateTenant } from "../../controllers/schemas/saas/TenantSchema";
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
}

export default TenantService;