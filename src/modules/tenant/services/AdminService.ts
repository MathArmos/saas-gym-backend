import { Admin, AdminWithoutPassword, CreateAdminData, UpdateAdminData } from '../models/Admin';
import InMemoryAdminRepository from '../repositories/in-memory/InMemoryAdminRepository';
import PrismaAdminRepository from '../repositories/prisma/PrismaAdminRepository';
import PasswordService from '../../auth/services/PasswordService';
import { NotFoundError, ConflictError } from '../../../shared/errors';

type AdminRepository = InMemoryAdminRepository | PrismaAdminRepository;

class AdminService {

    constructor(
        private readonly _adminRepository: AdminRepository
    ) {}

    // Remove password do objeto para retorno seguro
    private excludePassword(admin: Admin): AdminWithoutPassword {
        const { password, ...adminWithoutPassword } = admin;
        return adminWithoutPassword;
    }

    async createAdmin(data: CreateAdminData): Promise<AdminWithoutPassword> {
        // Verifica email único por tenant
        const existingByEmail = await this._adminRepository.findByEmail(data.email, data.tenantId);
        if (existingByEmail) {
            throw new ConflictError('Email ja esta em uso neste tenant');
        }

        // Verifica CPF único por tenant (se informado)
        if (data.cpf) {
            const existingByCpf = await this._adminRepository.findByCpf(data.cpf, data.tenantId);
            if (existingByCpf) {
                throw new ConflictError('CPF ja esta em uso neste tenant');
            }
        }

        // Hash da senha
        const hashedPassword = await PasswordService.hash(data.password);

        const admin = await this._adminRepository.create({
            ...data,
            password: hashedPassword
        });

        console.log(`[SECURITY] Admin created: ${admin.id} | Email: ${admin.email} | Tenant: ${admin.tenantId}`);

        return this.excludePassword(admin);
    }

    async getAllAdmins(tenantId: string): Promise<AdminWithoutPassword[]> {
        const admins = await this._adminRepository.findAll(tenantId);
        // Retorna apenas admins ativos e sem password
        return admins
            .filter(a => a.isActive)
            .map(a => this.excludePassword(a));
    }

    async getAdminById(id: string, tenantId: string): Promise<AdminWithoutPassword> {
        const admin = await this._adminRepository.findById(id, tenantId);

        if (!admin) {
            throw new NotFoundError('Admin nao encontrado');
        }

        return this.excludePassword(admin);
    }

    async updateAdmin(id: string, tenantId: string, data: UpdateAdminData): Promise<AdminWithoutPassword> {
        const existingAdmin = await this._adminRepository.findById(id, tenantId);

        if (!existingAdmin) {
            throw new NotFoundError('Admin nao encontrado');
        }

        // Verifica email único se estiver sendo alterado
        if (data.email && data.email !== existingAdmin.email) {
            const adminWithSameEmail = await this._adminRepository.findByEmail(data.email, tenantId);
            if (adminWithSameEmail) {
                throw new ConflictError('Email ja esta em uso neste tenant');
            }
        }

        // Verifica CPF único se estiver sendo alterado
        if (data.cpf && data.cpf !== existingAdmin.cpf) {
            const adminWithSameCpf = await this._adminRepository.findByCpf(data.cpf, tenantId);
            if (adminWithSameCpf) {
                throw new ConflictError('CPF ja esta em uso neste tenant');
            }
        }

        // Hash da nova senha se informada
        let updateData = { ...data };
        if (data.password) {
            updateData.password = await PasswordService.hash(data.password);
            console.log(`[SECURITY] Password changed for Admin: ${id} | Tenant: ${tenantId}`);
        }

        const updatedAdmin = await this._adminRepository.update(id, tenantId, updateData);

        if (!updatedAdmin) {
            throw new NotFoundError('Admin nao encontrado');
        }

        console.log(`[SECURITY] Admin updated: ${id} | Tenant: ${tenantId}`);

        return this.excludePassword(updatedAdmin);
    }

    async archiveAdmin(id: string, tenantId: string): Promise<AdminWithoutPassword> {
        const existingAdmin = await this._adminRepository.findById(id, tenantId);

        if (!existingAdmin) {
            throw new NotFoundError('Admin nao encontrado');
        }

        if (!existingAdmin.isActive) {
            throw new ConflictError('Admin ja esta arquivado');
        }

        const archivedAdmin = await this._adminRepository.archive(id, tenantId);

        if (!archivedAdmin) {
            throw new NotFoundError('Admin nao encontrado');
        }

        console.log(`[SECURITY] Admin archived: ${id} | Tenant: ${tenantId}`);

        return this.excludePassword(archivedAdmin);
    }
}

export default AdminService;
