import { Tenant, CreateTenantData } from '../../../models/saas/Tenant';
import { randomUUID } from 'crypto';
import { TenantStatus } from '../../../models/saas/enums';

class InMemoryTenantRepository {
    private tenants: Tenant[] = [];

    async create(data: CreateTenantData): Promise<Tenant> {
        const tenant: Tenant = {
            id: randomUUID(),
            cnpj: data.cnpj,
            name: data.name,
            email: data.email,
            phone: data.phone,
            slug: data.slug,
            asaasApiKey: data.asaasApiKey ?? null,
            isActive: true,
            status: TenantStatus.ACTIVE,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.tenants.push(tenant);
        return tenant;
    }

    async findByCnpj(cnpj: string): Promise<Tenant | null> {
        return this.tenants.find(item => item.cnpj === cnpj) || null;
    }

    async findByEmail(email: string): Promise<Tenant | null> {
        return this.tenants.find(item => item.email === email) || null;
    }

    async findBySlug(slug: string): Promise<Tenant | null> {
        return this.tenants.find(item => item.slug === slug) || null;
    }

    async findAll(): Promise<Tenant[]> {
        return this.tenants;
    }

    async findById(id: string): Promise<Tenant | null> {
        return this.tenants.find(item => item.id === id) || null;
    }


}

export default InMemoryTenantRepository;
