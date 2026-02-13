/**
 * Factory para GatewayConfigService
 * Injeta dependências corretamente
 */

import { PrismaClient } from '@prisma/client';
import GatewayConfigService from '../services/GatewayConfigService';
import PrismaGatewayConfigRepository from '../repositories/PrismaGatewayConfigRepository';
import { InMemoryGatewayConfigRepository } from '../repositories/in-memory/InMemoryGatewayConfigRepository';

const prisma = new PrismaClient();

let gatewayConfigService: GatewayConfigService | null = null;

export function getGatewayConfigService(): GatewayConfigService {
    if (!gatewayConfigService) {
        // Usar in-memory repository em ambiente de teste
        const repository = process.env.NODE_ENV === 'test'
            ? new InMemoryGatewayConfigRepository()
            : new PrismaGatewayConfigRepository(prisma);

        gatewayConfigService = new GatewayConfigService(repository);
    }
    return gatewayConfigService;
}

// Para testes: permite resetar o singleton
export function resetGatewayConfigService(): void {
    gatewayConfigService = null;
}
