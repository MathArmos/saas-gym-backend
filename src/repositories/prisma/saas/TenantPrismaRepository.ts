import { PrismaClient } from "@prisma/client";
import { Tenant, CreateTenantData } from "../../../models/saas/Tenant";
import { TenantStatus } from "../../../models/saas/enums";

class PrismaTenantRepository {
    private prisma: PrismaClient;

    constructor(prismaClient: PrismaClient) {
        this.prisma = prismaClient;
    }
    
    async create(data: CreateTenantData): Promise<Tenant> {
        const tenant = await this.prisma.tenant.create({
            data
        });

        return tenant as Tenant;
    }
}

export default PrismaTenantRepository;