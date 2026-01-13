import { ICreateSaasAdmin } from "../../controllers/schemas/saas/SaasAdminSchema";
import InMemorySaasAdminRepository from "../../repositories/in-memory/saas/InMemorySaasAdminRepository";
import { SaasRole } from "../../models/saas/enums";

class SaasAdminService {
    
    constructor(
        private readonly _inMemorySaasAdminRepository: InMemorySaasAdminRepository) {}

    async createSaasAdmin(data: ICreateSaasAdmin) {
        
        const existingEmail = await this._inMemorySaasAdminRepository.findByEmail(data.email);

        if (existingEmail) {
            throw new Error('Email já cadastrado');
        }

        const createData = {
            ...data,
            role: data.role as SaasRole
        };

        const createdSaasAdmin = await this._inMemorySaasAdminRepository.create(createData);
        
        return createdSaasAdmin;
    }
}

export default SaasAdminService;