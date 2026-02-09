/**
 * AccessLog Domain Model
 *
 * Pure TypeScript model without Prisma dependency.
 * Represents an access log entry (entry/exit) from an access control device.
 */

export type AccessDirection = 'ENTRY' | 'EXIT';

export interface AccessLog {
  id: string;
  tenantId: string;
  memberId: string;
  deviceId: string;
  serialNumber: string;
  timestamp: Date;
  direction: AccessDirection;
  accessGranted: boolean;
  biometryVerified: boolean;
  peripheral?: string;
  reason?: string;
  createdAt: Date;
}

/**
 * Type for creating a new AccessLog (omits auto-generated fields)
 */
export type CreateAccessLog = Omit<AccessLog, 'id' | 'createdAt'> & {
  timestamp?: Date; // Optional, defaults to now
};

/**
 * Type for updating an AccessLog (partial, only updatable fields)
 */
export type UpdateAccessLog = Partial<
  Pick<AccessLog, 'reason' | 'accessGranted' | 'biometryVerified'>
>;

/**
 * Type for filtering AccessLogs in queries
 */
export interface AccessLogFilters {
  tenantId: string;
  memberId?: string;
  deviceId?: string;
  direction?: AccessDirection;
  accessGranted?: boolean;
  startDate?: Date;
  endDate?: Date;
  peripheral?: string;
}
