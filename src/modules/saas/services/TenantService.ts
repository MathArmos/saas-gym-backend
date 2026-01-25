import { ICreateTenant, IUpdateTenant } from "../controllers/schemas/TenantSchema";
import PrismaTenantRepository from "../repositories/prisma/PrismaTenantRepository";
import { ICustomerGateway } from "../../../shared/integrations/interfaces";
import { PaymentGatewayError } from "../../../shared/integrations/interfaces";
import { PaymentGatewayErrorHelper } from "../../../shared/integrations/errors/PaymentGatewayErrorsHelper";
import { NotFoundError, ConflictError } from "../../../shared/errors";
import { TenantStatus } from "../models";

class TenantService {

    constructor(
        private readonly _tenantRepository: PrismaTenantRepository,
        private readonly _customerGateway: ICustomerGateway
    ) { }

    async createTenant(data: ICreateTenant) {

        const existingCnpj = await this._tenantRepository.findByCnpj(data.cnpj);

        if (existingCnpj) {
            throw new ConflictError('CNPJ já cadastrado');
        }

        const existingEmail = await this._tenantRepository.findByEmail(data.email);

        if (existingEmail) {
            throw new ConflictError('Email já cadastrado');
        }

        const existingSlug = await this._tenantRepository.findBySlug(data.slug);

        if (existingSlug) {
            throw new ConflictError('Slug já cadastrado');
        }

        try {
            const gatewayCustomer = await this._customerGateway.createCustomer({
                name: data.name,
                document: data.cnpj,
                email: data.email,
                phone: data.phone,
                externalReference: data.slug
            });

            const createdTenant = await this._tenantRepository.create({
                ...data,
                gatewayCustomerId: gatewayCustomer.id
            });

            return createdTenant;
        } catch (error: any) {
            if (error instanceof PaymentGatewayError) {
                throw PaymentGatewayErrorHelper.mapToDomainError(error, 'Cliente');
            }
            throw error;
        }
    }

    async getAllTenants() {
        const tenants = await this._tenantRepository.findAllActive();
        return tenants.filter(item => item.status);
    }

    async getTenantById(id: string) {
        const tenant = await this._tenantRepository.findById(id);

        if (!tenant) {
            throw new NotFoundError('Tenant não encontrado');
        }

        return tenant;
    }

    async updateTenant(id: string, data: IUpdateTenant) {

        const existingTenant = await this._tenantRepository.findById(id);

        if (!existingTenant) {
            throw new NotFoundError('Tenant não encontrado');
        }

        if (data.email && data.email !== existingTenant.email) {
            const emailExists = await this._tenantRepository.findByEmail(data.email);
            if (emailExists) {
                throw new ConflictError('Email já cadastrado');
            }
        }

        if (data.slug && data.slug !== existingTenant.slug) {
            const slugExists = await this._tenantRepository.findBySlug(data.slug);
            if (slugExists) {
                throw new ConflictError('Slug já cadastrado');
            }
        }

        const updateData: Parameters<typeof this._tenantRepository.update>[1] = {};

        if (data.name !== undefined) updateData.name = data.name;
        if (data.email !== undefined) updateData.email = data.email;
        if (data.phone !== undefined) updateData.phone = data.phone;
        if (data.slug !== undefined) updateData.slug = data.slug;
        if (data.gatewayApiKey !== undefined) updateData.gatewayApiKey = data.gatewayApiKey;
        if (data.status !== undefined) updateData.status = data.status as TenantStatus;

        const updatedTenant = await this._tenantRepository.update(id, updateData);
        return updatedTenant;
    }

    async archiveTenant(id: string) {

        const existingTenant = await this._tenantRepository.findById(id);

        if (!existingTenant) {
            throw new NotFoundError('Tenant não encontrado');
        }

        if (existingTenant.status !== 'ACTIVE') {
            throw new ConflictError('Tenant já está arquivado ou suspenso');
        }

        // TER MAIS UMA REGRA PARAR VERIFICAR O STATUS ????

        const archivedTenant = await this._tenantRepository.update(id, {
            status: 'SUSPENDED',
        });

        return archivedTenant;
    }
}

export default TenantService;