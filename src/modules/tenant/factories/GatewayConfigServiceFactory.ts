/**
 * Factory para GatewayConfigService
 * Injeta dependências corretamente
 */

import { PrismaClient } from '@prisma/client';
import GatewayConfigService from '../services/GatewayConfigService';
import PrismaGatewayConfigRepository from '../repositories/PrismaGatewayConfigRepository';

const prisma = new PrismaClient();

let gatewayConfigService: GatewayConfigService | null = null;

export function getGatewayConfigService(): GatewayConfigService {
    if (!gatewayConfigService) {
        const repository = new PrismaGatewayConfigRepository(prisma);
        gatewayConfigService = new GatewayConfigService(repository);
    }
    return gatewayConfigService;
}

// Para testes: permite resetar o singleton
export function resetGatewayConfigService(): void {
    gatewayConfigService = null;
}
