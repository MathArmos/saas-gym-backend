import { AccessLog, CreateAccessLog, UpdateAccessLog, AccessLogFilters } from '../models/AccessLog';

/**
 * AccessLog Repository Interface
 *
 * Defines the contract for AccessLog data access.
 * Implementations: InMemory (tests) and Prisma (production).
 */
export interface IAccessLogRepository {
  /**
   * Creates a new access log entry
   */
  create(data: CreateAccessLog): Promise<AccessLog>;

  /**
   * Finds an access log by ID
   */
  findById(id: string, tenantId: string): Promise<AccessLog | null>;

  /**
   * Finds all access logs for a tenant with optional filters
   */
  findMany(filters: AccessLogFilters, limit?: number, offset?: number): Promise<AccessLog[]>;

  /**
   * Finds access logs for a specific member
   */
  findByMemberId(memberId: string, tenantId: string, limit?: number): Promise<AccessLog[]>;

  /**
   * Finds access logs for a specific device
   */
  findByDeviceId(deviceId: string, tenantId: string, limit?: number): Promise<AccessLog[]>;

  /**
   * Finds access logs within a date range
   */
  findByDateRange(
    tenantId: string,
    startDate: Date,
    endDate: Date,
    limit?: number
  ): Promise<AccessLog[]>;

  /**
   * Updates an access log
   */
  update(id: string, tenantId: string, data: UpdateAccessLog): Promise<AccessLog>;

  /**
   * Deletes an access log (soft delete if applicable)
   */
  delete(id: string, tenantId: string): Promise<void>;

  /**
   * Counts total access logs matching filters
   */
  count(filters: AccessLogFilters): Promise<number>;

  /**
   * Gets the latest access log for a member
   */
  getLatestByMemberId(memberId: string, tenantId: string): Promise<AccessLog | null>;
}
