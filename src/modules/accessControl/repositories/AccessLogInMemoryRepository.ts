import { randomUUID } from 'crypto';
import { IAccessLogRepository } from './IAccessLogRepository';
import { AccessLog, CreateAccessLog, UpdateAccessLog, AccessLogFilters } from '../models/AccessLog';

/**
 * In-Memory implementation of AccessLogRepository
 *
 * Used for testing without database dependency.
 * Data is stored in memory and reset between test runs.
 */
export class AccessLogInMemoryRepository implements IAccessLogRepository {
  private logs: AccessLog[] = [];

  async create(data: CreateAccessLog): Promise<AccessLog> {
    const log: AccessLog = {
      id: randomUUID(),
      ...data,
      timestamp: data.timestamp || new Date(),
      createdAt: new Date(),
    };

    this.logs.push(log);
    return log;
  }

  async findById(id: string, tenantId: string): Promise<AccessLog | null> {
    const log = this.logs.find((l) => l.id === id && l.tenantId === tenantId);
    return log || null;
  }

  async findMany(
    filters: AccessLogFilters,
    limit: number = 100,
    offset: number = 0
  ): Promise<AccessLog[]> {
    let filtered = this.logs.filter((log) => log.tenantId === filters.tenantId);

    if (filters.memberId) {
      filtered = filtered.filter((log) => log.memberId === filters.memberId);
    }

    if (filters.deviceId) {
      filtered = filtered.filter((log) => log.deviceId === filters.deviceId);
    }

    if (filters.direction) {
      filtered = filtered.filter((log) => log.direction === filters.direction);
    }

    if (filters.accessGranted !== undefined) {
      filtered = filtered.filter((log) => log.accessGranted === filters.accessGranted);
    }

    if (filters.peripheral) {
      filtered = filtered.filter((log) => log.peripheral === filters.peripheral);
    }

    if (filters.startDate) {
      filtered = filtered.filter((log) => log.timestamp >= filters.startDate!);
    }

    if (filters.endDate) {
      filtered = filtered.filter((log) => log.timestamp <= filters.endDate!);
    }

    // Sort by timestamp descending (newest first)
    filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    return filtered.slice(offset, offset + limit);
  }

  async findByMemberId(
    memberId: string,
    tenantId: string,
    limit: number = 100
  ): Promise<AccessLog[]> {
    return this.findMany({ tenantId, memberId }, limit);
  }

  async findByDeviceId(
    deviceId: string,
    tenantId: string,
    limit: number = 100
  ): Promise<AccessLog[]> {
    return this.findMany({ tenantId, deviceId }, limit);
  }

  async findByDateRange(
    tenantId: string,
    startDate: Date,
    endDate: Date,
    limit: number = 100
  ): Promise<AccessLog[]> {
    return this.findMany({ tenantId, startDate, endDate }, limit);
  }

  async update(id: string, tenantId: string, data: UpdateAccessLog): Promise<AccessLog> {
    const index = this.logs.findIndex((l) => l.id === id && l.tenantId === tenantId);

    if (index === -1) {
      throw new Error('AccessLog not found');
    }

    this.logs[index] = {
      ...this.logs[index],
      ...data,
    } as AccessLog;

    return this.logs[index]!;
  }

  async delete(id: string, tenantId: string): Promise<void> {
    const index = this.logs.findIndex((l) => l.id === id && l.tenantId === tenantId);

    if (index === -1) {
      throw new Error('AccessLog not found');
    }

    this.logs.splice(index, 1);
  }

  async count(filters: AccessLogFilters): Promise<number> {
    const filtered = await this.findMany(filters, Number.MAX_SAFE_INTEGER);
    return filtered.length;
  }

  async getLatestByMemberId(memberId: string, tenantId: string): Promise<AccessLog | null> {
    const logs = await this.findByMemberId(memberId, tenantId, 1);
    return logs[0] || null;
  }

  /**
   * Test helper: Clear all logs
   */
  clear(): void {
    this.logs = [];
  }

  /**
   * Test helper: Get all logs
   */
  getAll(): AccessLog[] {
    return this.logs;
  }
}
