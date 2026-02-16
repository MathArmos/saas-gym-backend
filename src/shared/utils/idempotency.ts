import prisma from '../../database/prisma';

interface IdempotencyCache {
  key: string;
  response: any;
  createdAt: Date;
}

const TTL_HOURS = 24;

export class IdempotencyService {
  private cache: Map<string, IdempotencyCache> = new Map();

  async check(key: string): Promise<any | null> {
    const cached = this.cache.get(key);

    if (cached) {
      const now = new Date();
      const expiresAt = new Date(cached.createdAt.getTime() + TTL_HOURS * 60 * 60 * 1000);

      if (now < expiresAt) {
        return cached.response;
      }

      this.cache.delete(key);
    }

    // In test environment, only use in-memory cache (skip Prisma)
    if (process.env.NODE_ENV === 'test') {
      return null;
    }

    const dbCache = await prisma.payment.findFirst({
      where: { idempotencyKey: key }
    });

    if (dbCache) {
      const now = new Date();
      const expiresAt = new Date(dbCache.createdAt.getTime() + TTL_HOURS * 60 * 60 * 1000);

      if (now < expiresAt) {
        return dbCache;
      }
    }

    return null;
  }

  async save(key: string, response: any): Promise<void> {
    this.cache.set(key, {
      key,
      response,
      createdAt: new Date()
    });
  }

  clear(key: string): void {
    this.cache.delete(key);
  }
}

export const idempotencyService = new IdempotencyService();
