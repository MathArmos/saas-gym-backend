import prisma from '../../../../database/prisma';
import { Prisma } from '@prisma/client';
import { SaasAdmin, CreateSaasAdminData, UpdateSaasAdminData } from '../../models';

class PrismaSaasAdminRepository {

    async create(data: CreateSaasAdminData): Promise<SaasAdmin> {
        const saasAdmin = await prisma.saasAdmin.create({
            data: {
                name: data.name,
                email: data.email,
                password: data.password,
                role: data.role
            }
        });

        return {
            ...saasAdmin,
            role: saasAdmin.role
        };
    }

    async findAll(): Promise<SaasAdmin[]> {
        const saasAdmins = await prisma.saasAdmin.findMany();

        return saasAdmins.map(admin => ({
            ...admin,
            role: admin.role 
        }));
    }

    async findById(id: string): Promise<SaasAdmin | null> {
        const saasAdmin = await prisma.saasAdmin.findUnique({
            where: { id }
        });

        if (!saasAdmin) return null;

        return saasAdmin;
    }

    async findByEmail(email: string): Promise<SaasAdmin | null> {
        const saasAdmin = await prisma.saasAdmin.findUnique({
            where: { email }
        });

        if (!saasAdmin) return null;

        return saasAdmin
    }

    async update(id: string, data: Prisma.SaasAdminUpdateInput): Promise<SaasAdmin> {
    
        return prisma.saasAdmin.update({
        where: { id },
        data
    });
}




}

export default PrismaSaasAdminRepository;
