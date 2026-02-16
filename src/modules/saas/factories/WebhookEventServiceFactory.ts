import PrismaWebhookEventRepository from '../repositories/prisma/PrismaWebhookEventRepository';
import InMemoryWebhookEventRepository from '../repositories/in-memory/InMemoryWebhookEventRepository';

let _webhookEventRepository: PrismaWebhookEventRepository | InMemoryWebhookEventRepository | null = null;
let _useInMemory: boolean = false;

export const getWebhookEventRepository = (): PrismaWebhookEventRepository | InMemoryWebhookEventRepository => {
  if (!_webhookEventRepository) {
    _webhookEventRepository = _useInMemory
      ? new InMemoryWebhookEventRepository()
      : new PrismaWebhookEventRepository();
  }
  return _webhookEventRepository;
};

// Test utilities
export const setWebhookEventRepository = (repository: PrismaWebhookEventRepository | InMemoryWebhookEventRepository): void => {
  _webhookEventRepository = repository;
};

export const useInMemoryRepository = (): void => {
  _useInMemory = true;
  _webhookEventRepository = null;
};

export const resetWebhookEventFactory = (): void => {
  _webhookEventRepository = null;
  _useInMemory = false;
};
