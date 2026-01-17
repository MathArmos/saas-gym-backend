import { ICreateTenant, IUpdateTenant } from "../controllers/schemas/TenantSchema";
import InMemoryTenantRepository from "../repositories/in-memory/InMemoryTenantRepository";
import { ICustomerGateway } from "../../../shared/integrations/interfaces";

class TenantService {

    constructor(
        private readonly _inMemoryTenantRepository: InMemoryTenantRepository,
        private readonly _customerGateway: ICustomerGateway
    ) {}

    async createTenant(data: ICreateTenant) {

        const existingCnpj = await this._inMemoryTenantRepository.findByCnpj(data.cnpj);

        if (existingCnpj) {
            throw new Error('CNPJ já cadastrado');
        }

        const existingEmail = await this._inMemoryTenantRepository.findByEmail(data.email);

        if (existingEmail) {
            throw new Error('Email já cadastrado');
        }

        const existingSlug = await this._inMemoryTenantRepository.findBySlug(data.slug);

        if (existingSlug) {
            throw new Error('Slug já cadastrado');
        }

        const gatewayCustomer = await this._customerGateway.createCustomer({
            name: data.name,
            document: data.cnpj,
            email: data.email,
            phone: data.phone,
            externalReference: data.slug
        });

        const createdTenant = await this._inMemoryTenantRepository.create({
            ...data,
            gatewayCustomerId: gatewayCustomer.id
        });

        return createdTenant;
    }

    async getAllTenants() {
        const tenants = await this._inMemoryTenantRepository.findAll();
        return tenants.filter(item => item.isActive);
    }

    async getTenantById(id: string) {
        const tenant = await this._inMemoryTenantRepository.findById(id);

        if (!tenant) {
            throw new Error('Tenant não encontrado');
        }

        return tenant;
    }

    async updateTenant(id: string, data: IUpdateTenant) {

        const existingTenant = await this._inMemoryTenantRepository.findById(id);

        if (!existingTenant) {
            throw new Error('Tenant não encontrado');
        }

        if (data.email && data.email !== existingTenant.email) {
            const emailExists = await this._inMemoryTenantRepository.findByEmail(data.email);
            if (emailExists) {
                throw new Error('Email já cadastrado');
            }
        }

        if (data.slug && data.slug !== existingTenant.slug) {
            const slugExists = await this._inMemoryTenantRepository.findBySlug(data.slug);
            if (slugExists) {
                throw new Error('Slug já cadastrado');
            }
        }

        const updateData: Parameters<typeof this._inMemoryTenantRepository.update>[1] = {};

        if (data.name !== undefined) updateData.name = data.name;
        if (data.email !== undefined) updateData.email = data.email;
        if (data.phone !== undefined) updateData.phone = data.phone;
        if (data.slug !== undefined) updateData.slug = data.slug;
        if (data.gatewayApiKey !== undefined) updateData.gatewayApiKey = data.gatewayApiKey;
        if (data.isActive !== undefined) updateData.isActive = data.isActive;
        if (data.status !== undefined) updateData.status = data.status;

        const updatedTenant = await this._inMemoryTenantRepository.update(id, updateData);
        return updatedTenant;
    }

    async archiveTenant(id: string) {

        const existingTenant = await this._inMemoryTenantRepository.findById(id);

        if (!existingTenant) {
            throw new Error('Tenant não encontrado');
        }

        if (!existingTenant.isActive) {
            throw new Error('Tenant já está arquivado');
        }

        const archivedTenant = await this._inMemoryTenantRepository.update(id, {
            isActive: false
        });

        return archivedTenant;
    }
}

export default TenantService;