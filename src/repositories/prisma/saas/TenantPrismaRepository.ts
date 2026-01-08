import { PrismaClient, TenantStatus } from "@prisma/client";

const prisma = new PrismaClient();

class TenantPrismaRepository {
    
    async create() {
        const newTenant = await prisma.tenant.create({
            data: {
                id: '123',
                cnpj: '00000000',
                name: 'teste',
                email: 'XXXXXXXXXXXXXXX',
                phone: '44999999999',
                slug: 'xxxx',
                isActive: true,
                status: TenantStatus.ACTIVE
            }
        });

    }
}

export default TenantPrismaRepository;