import { ICreateSaasAdmin, IUpdateSaasAdmin } from "../../controllers/schemas/saas/SaasAdminSchema";
import InMemorySaasAdminRepository from "../../repositories/in-memory/saas/InMemorySaasAdminRepository";
import { SaasRole } from "../../models/saas/enums";
import { SaasAdmin } from "../../models/saas";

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

    async getAllSaasAdmin() {
        const saasAdmins = await this._inMemorySaasAdminRepository.findAll();
        return saasAdmins.filter(item => item.isActive);
    }

    async getSaasAdminById(id: string) {
        const saasAdmin = await this._inMemorySaasAdminRepository.findById(id);

        if (!saasAdmin) {
            throw new Error('SaasAdmin não encontrado');   
        }

        return saasAdmin;
    }

    async updateSaasAdmin(id: string, data: IUpdateSaasAdmin) {
        const existingSaasAdmin = await this._inMemorySaasAdminRepository.findById(id);

        if (!existingSaasAdmin) {
            throw new Error('SaasAdmin não encontrado');
        }

        if (data.email && data.email !== existingSaasAdmin.email) {
            const emailExists = await this._inMemorySaasAdminRepository.findByEmail(data.email);
            if (emailExists) {
                throw new Error('Email já cadastrado');
            }
        }

        const updateData: any = {};
        
        if (data.email) updateData.email = data.email;
        if (data.password) updateData.password = data.password;
        if (data.name) updateData.name = data.name;
        if (data.role) updateData.role = data.role as SaasRole;

        const updatedSaasAdmin = await this._inMemorySaasAdminRepository.update(id, updateData);
        return updatedSaasAdmin;
    }   

    async archiveSaasAdmin(id: string) {
        const existingSaasAdmin = await this._inMemorySaasAdminRepository.findById(id);

        if(!existingSaasAdmin) {
            throw new Error('SaasAdmin não encontrado');
        }

        if(!existingSaasAdmin.isActive) {
            throw new Error('SaasAdmin já está arquivado');
        }

        const archivedSaasAdmin = await this._inMemorySaasAdminRepository.update(id, { 
            isActive: false 
        });

        return archivedSaasAdmin;
    }
}

export default SaasAdminService;