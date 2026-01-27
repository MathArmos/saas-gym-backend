import { ICreateSaasAdmin, IUpdateSaasAdmin } from "../controllers/schemas/SaasAdminSchema";
import PrismaSaasAdminRepository from "../repositories/prisma/PrismaSaasAdminRepository";
import { SaasRole, SaasAdmin, UpdateSaasAdminData } from "../models";
import { NotFoundError, ConflictError } from "../../../shared/errors";
import PasswordService from "../../auth/services/PasswordService";

type SaasAdminWithoutPassword = Omit<SaasAdmin, 'password'>;

class SaasAdminService {

    constructor(
        private readonly _saasAdminRepository: PrismaSaasAdminRepository) {}

    private excludePassword(admin: SaasAdmin): SaasAdminWithoutPassword {
        const { password, ...adminWithoutPassword } = admin;
        return adminWithoutPassword;
    }

    async createSaasAdmin(data: ICreateSaasAdmin) {

        const existingEmail = await this._saasAdminRepository.findByEmail(data.email);

        if (existingEmail) {
            throw new ConflictError('Email já cadastrado');
        }

        const hashedPassword = await PasswordService.hash(data.password);

        const createData = {
            ...data,
            password: hashedPassword,
            role: data.role as SaasRole
        };

        const createdSaasAdmin = await this._saasAdminRepository.create(createData);

        return this.excludePassword(createdSaasAdmin);
    }

    async getAllSaasAdmin() {
        const saasAdmins = await this._saasAdminRepository.findAll();
        return saasAdmins
            .filter(item => item.isActive)
            .map(item => this.excludePassword(item));
    }

    async getSaasAdminById(id: string) {
        const saasAdmin = await this._saasAdminRepository.findById(id);

        if (!saasAdmin) {
            throw new NotFoundError('SaasAdmin não encontrado');
        }

        return this.excludePassword(saasAdmin);
    }

    async updateSaasAdmin(id: string, data: IUpdateSaasAdmin) {
    const existingSaasAdmin = await this._saasAdminRepository.findById(id);

    if (!existingSaasAdmin) {
        throw new NotFoundError('SaasAdmin não encontrado');
    }

    if (data.email && data.email !== existingSaasAdmin.email) {
        const emailExists = await this._saasAdminRepository.findByEmail(data.email);
        if (emailExists) {
            throw new ConflictError('Email já cadastrado');
        }
    }

    const updateData: Record<string, unknown> = {};
    if (data.email) updateData.email = data.email;
    if (data.password) updateData.password = await PasswordService.hash(data.password);
    if (data.name) updateData.name = data.name;
    if (data.role) updateData.role = data.role as SaasRole;

    const updatedSaasAdmin = await this._saasAdminRepository.update(id, updateData);


    return this.excludePassword(updatedSaasAdmin);
}



    async archiveSaasAdmin(id: string) {
        const existingSaasAdmin = await this._saasAdminRepository.findById(id);

        if(!existingSaasAdmin) {
            throw new NotFoundError('SaasAdmin não encontrado');
        }

        if(!existingSaasAdmin.isActive) {
            throw new ConflictError('SaasAdmin já está arquivado');
        }

        const archivedSaasAdmin = await this._saasAdminRepository.update(id, {
            isActive: false
        });

        return this.excludePassword(archivedSaasAdmin);
    }
}

export default SaasAdminService;