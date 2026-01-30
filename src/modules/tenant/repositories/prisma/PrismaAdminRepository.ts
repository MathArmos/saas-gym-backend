import prisma from '../../../../database/prisma';
import { Admin, CreateAdminData, UpdateAdminData } from '../../models/Admin';
import { TenantRole } from '../../models/enums';

class PrismaAdminRepository {

    private mapToAdmin(data: any): Admin {
        return {
            ...data,
            role: data.role as TenantRole
        };
    }

    async create(data: CreateAdminData): Promise<Admin> {
        const admin = await prisma.admin.create({
            data: {
                tenantId: data.tenantId,
                email: data.email,
                password: data.password,
                name: data.name,
                phone: data.phone,
                cpf: data.cpf || null,
                role: data.role || TenantRole.ADMIN
            }
        });

        return this.mapToAdmin(admin);
    }

    async findAll(tenantId: string): Promise<Admin[]> {
        const admins = await prisma.admin.findMany({
            where: { tenantId }
        });

        return admins.map(a => this.mapToAdmin(a));
    }

    async findById(id: string, tenantId: string): Promise<Admin | null> {
        const admin = await prisma.admin.findFirst({
            where: {
                id,
                tenantId
            }
        });

        return admin ? this.mapToAdmin(admin) : null;
    }

    async findByEmail(email: string, tenantId: string): Promise<Admin | null> {
        const admin = await prisma.admin.findFirst({
            where: {
                email,
                tenantId
            }
        });

        return admin ? this.mapToAdmin(admin) : null;
    }

    async findByCpf(cpf: string, tenantId: string): Promise<Admin | null> {
        const admin = await prisma.admin.findFirst({
            where: {
                cpf,
                tenantId
            }
        });

        return admin ? this.mapToAdmin(admin) : null;
    }

    async update(id: string, tenantId: string, data: UpdateAdminData): Promise<Admin | null> {
        const existingAdmin = await this.findById(id, tenantId);

        if (!existingAdmin) {
            return null;
        }

        const updateData: Record<string, unknown> = {};
        if (data.email !== undefined) updateData.email = data.email;
        if (data.password !== undefined) updateData.password = data.password;
        if (data.name !== undefined) updateData.name = data.name;
        if (data.phone !== undefined) updateData.phone = data.phone;
        if (data.cpf !== undefined) updateData.cpf = data.cpf || null;
        if (data.role !== undefined) updateData.role = data.role;
        if (data.isActive !== undefined) updateData.isActive = data.isActive;

        const updatedAdmin = await prisma.admin.update({
            where: { id },
            data: updateData
        });

        return this.mapToAdmin(updatedAdmin);
    }

    async archive(id: string, tenantId: string): Promise<Admin | null> {
        return this.update(id, tenantId, { isActive: false });
    }
}

export default PrismaAdminRepository;
