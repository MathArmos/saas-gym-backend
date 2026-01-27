import { Modality, CreateModalityData, UpdateModalityData } from '../models/Modality';
import InMemoryModalityRepository from '../repositories/in-memory/InMemoryModalityRepository';
import PrismaModalityRepository from '../repositories/prisma/PrismaModalityRepository';
import { NotFoundError, ConflictError } from '../../../shared/errors';

type ModalityRepository = InMemoryModalityRepository | PrismaModalityRepository;

class ModalityService {

    constructor(
        private readonly _modalityRepository: ModalityRepository
    ) {}

    async createModality(data: CreateModalityData): Promise<Modality> {
        const existingModality = await this._modalityRepository.findByName(data.name, data.tenantId);

        if (existingModality) {
            throw new ConflictError('Modalidade com este nome ja existe');
        }

        return this._modalityRepository.create(data);
    }

    async getAllModalities(tenantId: string): Promise<Modality[]> {
        const modalities = await this._modalityRepository.findAll(tenantId);
        return modalities.filter(m => m.isActive);
    }

    async getModalityById(id: string, tenantId: string): Promise<Modality> {
        const modality = await this._modalityRepository.findById(id, tenantId);

        if (!modality) {
            throw new NotFoundError('Modalidade nao encontrada');
        }

        return modality;
    }

    async updateModality(id: string, tenantId: string, data: UpdateModalityData): Promise<Modality> {
        const existingModality = await this._modalityRepository.findById(id, tenantId);

        if (!existingModality) {
            throw new NotFoundError('Modalidade nao encontrada');
        }

        if (data.name && data.name !== existingModality.name) {
            const modalityWithSameName = await this._modalityRepository.findByName(data.name, tenantId);
            if (modalityWithSameName) {
                throw new ConflictError('Modalidade com este nome ja existe');
            }
        }

        const updatedModality = await this._modalityRepository.update(id, tenantId, data);

        if (!updatedModality) {
            throw new NotFoundError('Modalidade nao encontrada');
        }

        return updatedModality;
    }

    async archiveModality(id: string, tenantId: string): Promise<Modality> {
        const existingModality = await this._modalityRepository.findById(id, tenantId);

        if (!existingModality) {
            throw new NotFoundError('Modalidade nao encontrada');
        }

        if (!existingModality.isActive) {
            throw new ConflictError('Modalidade ja esta arquivada');
        }

        // TODO: Verificar se existem Plans ativos vinculados antes de arquivar

        const archivedModality = await this._modalityRepository.archive(id, tenantId);

        if (!archivedModality) {
            throw new NotFoundError('Modalidade nao encontrada');
        }

        return archivedModality;
    }
}

export default ModalityService;
