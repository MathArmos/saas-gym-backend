import prisma from '../../../../database/prisma';
import { Prisma } from '@prisma/client';
import { Tenant, CreateTenantData } from '../../models';

class PrismaTenantRepository {

    async create(data: CreateTenantData): Promise<Tenant> {
        const tenant = await prisma.tenant.create({
            data: {
                cnpj: data.cnpj,
                name: data.name,
                email: data.email,
                phone: data.phone,
                slug: data.slug,
                gatewayApiKey: data.gatewayApiKey ?? null,
                gatewayCustomerId: data.gatewayCustomerId ?? null,
                postalCode: data.postalCode ?? null,
                address: data.address ?? null,
                addressNumber: data.addressNumber ?? null,
                province: data.province ?? null,
                city: data.city ?? null
            }
        });

        return {
            ...tenant,
            status: tenant.status,
            isActive: tenant.status === 'ACTIVE'
        };
    }

    async findByCnpj(cnpj: string): Promise<Tenant | null> {
        const tenant = await prisma.tenant.findUnique({
            where: { cnpj }
        });

        if (!tenant) return null;

        return {
            ...tenant,
            isActive: tenant.status === 'ACTIVE'
        }
    }

    async findByEmail(email: string): Promise<Tenant | null> {
        const tenant = await prisma.tenant.findUnique({
            where: { email }
        });

        if (!tenant) return null;

        return {
            ...tenant,
            isActive: tenant.status === 'ACTIVE'
        }
    }

    async findBySlug(slug: string): Promise<Tenant | null> {
        const tenant = await prisma.tenant.findUnique({
            where: { slug }
        });

        if (!tenant) return null;

        return {
            ...tenant,
            isActive: tenant.status === 'ACTIVE'
        }
    }

    async findAllActive(): Promise<Tenant[]> {
        const tenants = await prisma.tenant.findMany({
            where: {
                status: 'ACTIVE'
            }
        });
        return tenants.map(tenant => ({
            ...tenant,
            isActive: tenant.status === 'ACTIVE'
        }));
    }

    async findById(id: string): Promise<Tenant | null> {
        const tenant = await prisma.tenant.findUnique({
            where: { id }
        });

        if (!tenant) return null;

        return {
            ...tenant,
            isActive: tenant.status === 'ACTIVE'
        }
    }


    async update(id: string, data: Prisma.TenantUpdateInput): Promise<Tenant> {
        const tenant = await prisma.tenant.update({
            where: { id },
            data
        });

        return {
            ...tenant,
            isActive: tenant.status === 'ACTIVE'
        };
    }

}

export default PrismaTenantRepository;
