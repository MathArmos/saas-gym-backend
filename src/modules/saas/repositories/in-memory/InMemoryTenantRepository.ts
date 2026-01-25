import { randomUUID } from 'crypto';
import { Tenant, CreateTenantData, UpdateTenantData, TenantStatus } from '../../models';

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
            gatewayApiKey: data.gatewayApiKey ?? null,
            gatewayCustomerId: data.gatewayCustomerId ?? null,
            postalCode: data.postalCode ?? null,
            address: data.address ?? null,
            addressNumber: data.addressNumber ?? null,
            province: data.province ?? null,
            city: data.city ?? null,
            status: TenantStatus.ACTIVE,
            isActive: true,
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

    async findAllActive(): Promise<Tenant[]> {
        return this.tenants.filter(item => item.status === 'ACTIVE');
    }

    async findById(id: string): Promise<Tenant | null> {
        return this.tenants.find(item => item.id === id) || null;
    }

    async update(id: string, data: UpdateTenantData): Promise<Tenant | null> {
        const index = this.tenants.findIndex(item => item.id === id);
        if (index === -1) {
            return null;
        }

        const currentTenant = this.tenants[index]!;
        const updatedTenant: Tenant = {
            id: currentTenant.id,
            cnpj: currentTenant.cnpj,
            name: data.name ?? currentTenant.name,
            email: data.email ?? currentTenant.email,
            phone: data.phone ?? currentTenant.phone,
            slug: data.slug ?? currentTenant.slug,
            gatewayApiKey: data.gatewayApiKey !== undefined ? data.gatewayApiKey : currentTenant.gatewayApiKey,
            gatewayCustomerId: data.gatewayCustomerId !== undefined ? data.gatewayCustomerId : currentTenant.gatewayCustomerId,
            postalCode: data.postalCode !== undefined ? data.postalCode : currentTenant.postalCode,
            address: data.address !== undefined ? data.address : currentTenant.address,
            addressNumber: data.addressNumber !== undefined ? data.addressNumber : currentTenant.addressNumber,
            province: data.province !== undefined ? data.province : currentTenant.province,
            city: data.city !== undefined ? data.city : currentTenant.city,
            status: data.status ?? currentTenant.status,
            isActive: (data.status ?? currentTenant.status) === 'ACTIVE',
            createdAt: currentTenant.createdAt,
            updatedAt: new Date()
        };

        this.tenants[index] = updatedTenant;
        return updatedTenant;
    }
}

export default InMemoryTenantRepository;
