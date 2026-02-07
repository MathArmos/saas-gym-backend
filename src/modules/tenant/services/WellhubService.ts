import { WellhubCheckin } from '../models/WellhubCheckin';
import { WellhubUser } from '../models/WellhubUser';
import { WellhubGymConfig, CreateWellhubGymConfig } from '../models/WellhubGymConfig';
import { IWellhubUserRepository } from '../repositories/IWellhubUserRepository';
import { IWellhubCheckinRepository, WellhubCheckinFilters } from '../repositories/IWellhubCheckinRepository';
import { IWellhubGymConfigRepository } from '../repositories/IWellhubGymConfigRepository';
import { NotFoundError, ValidationError } from '../../../shared/errors';

export interface WebhookUserData {
    unique_token: string;
    first_name: string;
    last_name: string;
    email?: string;
    phone_number?: string;
}

export interface WebhookProduct {
    id: number;
    description: string;
}

class WellhubService {

    constructor(
        private readonly _wellhubUserRepository: IWellhubUserRepository,
        private readonly _wellhubCheckinRepository: IWellhubCheckinRepository,
        private readonly _wellhubGymConfigRepository: IWellhubGymConfigRepository
    ) { }

    async handleCheckin(
        wellhubGymId: number,
        userData: WebhookUserData,
        product?: WebhookProduct
    ): Promise<WellhubCheckin> {
        const config = await this._wellhubGymConfigRepository.findByWellhubGymId(wellhubGymId);

        if (!config) {
            throw new NotFoundError('Configuracao Wellhub nao encontrada para esta academia');
        }

        if (!config.isActive) {
            throw new ValidationError('Integracao Wellhub desativada para esta academia');
        }

        const tenantId = config.tenantId;

        let user = await this._wellhubUserRepository.findByWellhubId(userData.unique_token, tenantId);

        if (!user) {
            const createData: Parameters<IWellhubUserRepository['create']>[0] = {
                tenantId,
                wellhubId: userData.unique_token,
                firstName: userData.first_name,
                lastName: userData.last_name,
            };
            if (userData.email) createData.email = userData.email;
            if (userData.phone_number) createData.phone = userData.phone_number;

            user = await this._wellhubUserRepository.create(createData);
        } else {
            const updateData: Parameters<IWellhubUserRepository['update']>[2] = {
                firstName: userData.first_name,
                lastName: userData.last_name,
            };
            if (userData.email !== undefined) updateData.email = userData.email || null;
            if (userData.phone_number !== undefined) updateData.phone = userData.phone_number || null;

            await this._wellhubUserRepository.update(user.id, tenantId, updateData);
        }

        const checkinData: Parameters<IWellhubCheckinRepository['create']>[0] = {
            tenantId,
            wellhubUserId: user.id,
            wellhubGymId,
        };
        if (product?.id) checkinData.productId = product.id;
        if (product?.description) checkinData.productDescription = product.description;

        const checkin = await this._wellhubCheckinRepository.create(checkinData);

        return checkin;
    }

    async markCheckinValidated(checkinId: string, tenantId: string): Promise<WellhubCheckin> {
        const checkin = await this._wellhubCheckinRepository.markAsValidated(checkinId, tenantId);

        if (!checkin) {
            throw new NotFoundError('Check-in nao encontrado');
        }

        return checkin;
    }

    async markCheckinFailed(checkinId: string, tenantId: string, errorMessage: string): Promise<WellhubCheckin> {
        const checkin = await this._wellhubCheckinRepository.markAsFailed(checkinId, tenantId, errorMessage);

        if (!checkin) {
            throw new NotFoundError('Check-in nao encontrado');
        }

        return checkin;
    }

    async getCheckins(tenantId: string, filters?: WellhubCheckinFilters): Promise<WellhubCheckin[]> {
        return this._wellhubCheckinRepository.findAll(tenantId, filters);
    }

    async getConfig(tenantId: string): Promise<WellhubGymConfig | null> {
        return this._wellhubGymConfigRepository.findByTenantId(tenantId);
    }

    async getConfigByGymId(wellhubGymId: number): Promise<WellhubGymConfig | null> {
        return this._wellhubGymConfigRepository.findByWellhubGymId(wellhubGymId);
    }

    async createOrUpdateConfig(data: CreateWellhubGymConfig): Promise<WellhubGymConfig> {
        const existing = await this._wellhubGymConfigRepository.findByTenantId(data.tenantId);

        if (existing) {
            const updateData: Parameters<IWellhubGymConfigRepository['update']>[1] = {
                wellhubGymId: data.wellhubGymId,
            };
            if (data.webhookSecret !== undefined) updateData.webhookSecret = data.webhookSecret || null;
            if (data.authToken !== undefined) updateData.authToken = data.authToken || null;

            const updated = await this._wellhubGymConfigRepository.update(data.tenantId, updateData);
            return updated!;
        }

        return this._wellhubGymConfigRepository.create(data);
    }

    async getWellhubUsers(tenantId: string): Promise<WellhubUser[]> {
        return this._wellhubUserRepository.findAll(tenantId);
    }
}

export default WellhubService;
