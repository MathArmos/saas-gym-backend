import { PrismaClient, AccessDirection as PrismaAccessDirection } from '@prisma/client';
import { IAccessLogRepository } from './IAccessLogRepository';
import {
  AccessLog,
  CreateAccessLog,
  UpdateAccessLog,
  AccessLogFilters,
  AccessDirection,
} from '../models/AccessLog';

/**
 * Prisma implementation of AccessLogRepository
 *
 * Maps between Prisma models and domain models.
 * Used in production with PostgreSQL database.
 */
export class AccessLogPrismaRepository implements IAccessLogRepository {
  constructor(private prisma: PrismaClient) {}

  /**
   * Converts Prisma AccessDirection enum to domain AccessDirection
   */
  private toDomainDirection(direction: PrismaAccessDirection): AccessDirection {
    return direction as AccessDirection;
  }

  /**
   * Converts domain AccessDirection to Prisma AccessDirection enum
   */
  private toPrismaDirection(direction: AccessDirection): PrismaAccessDirection {
    return direction as PrismaAccessDirection;
  }

  /**
   * Converts Prisma AccessLog to domain AccessLog
   */
  private toDomain(prismaLog: any): AccessLog {
    return {
      id: prismaLog.id,
      tenantId: prismaLog.tenantId,
      memberId: prismaLog.memberId,
      deviceId: prismaLog.deviceId,
      serialNumber: prismaLog.serialNumber,
      timestamp: prismaLog.timestamp,
      direction: this.toDomainDirection(prismaLog.direction),
      accessGranted: prismaLog.accessGranted,
      biometryVerified: prismaLog.biometryVerified,
      peripheral: prismaLog.peripheral || undefined,
      reason: prismaLog.reason || undefined,
      createdAt: prismaLog.createdAt,
    };
  }

  async create(data: CreateAccessLog): Promise<AccessLog> {
    const prismaLog = await this.prisma.accessLog.create({
      data: {
        tenantId: data.tenantId,
        memberId: data.memberId,
        deviceId: data.deviceId,
        serialNumber: data.serialNumber,
        timestamp: data.timestamp || new Date(),
        direction: this.toPrismaDirection(data.direction),
        accessGranted: data.accessGranted,
        biometryVerified: data.biometryVerified,
        peripheral: data.peripheral,
        reason: data.reason,
      } as any,
    });

    return this.toDomain(prismaLog);
  }

  async findById(id: string, tenantId: string): Promise<AccessLog | null> {
    const prismaLog = await this.prisma.accessLog.findFirst({
      where: { id, tenantId },
    });

    return prismaLog ? this.toDomain(prismaLog) : null;
  }

  async findMany(
    filters: AccessLogFilters,
    limit: number = 100,
    offset: number = 0
  ): Promise<AccessLog[]> {
    const where: any = {
      tenantId: filters.tenantId,
    };

    if (filters.memberId) {
      where.memberId = filters.memberId;
    }

    if (filters.deviceId) {
      where.deviceId = filters.deviceId;
    }

    if (filters.direction) {
      where.direction = this.toPrismaDirection(filters.direction);
    }

    if (filters.accessGranted !== undefined) {
      where.accessGranted = filters.accessGranted;
    }

    if (filters.peripheral) {
      where.peripheral = filters.peripheral;
    }

    if (filters.startDate || filters.endDate) {
      where.timestamp = {};
      if (filters.startDate) {
        where.timestamp.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.timestamp.lte = filters.endDate;
      }
    }

    const prismaLogs = await this.prisma.accessLog.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit,
      skip: offset,
    });

    return prismaLogs.map((log) => this.toDomain(log));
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
    const prismaLog = await this.prisma.accessLog.update({
      where: { id },
      data: {
        reason: data.reason,
        accessGranted: data.accessGranted,
        biometryVerified: data.biometryVerified,
      } as any,
    });

    return this.toDomain(prismaLog);
  }

  async delete(id: string, tenantId: string): Promise<void> {
    await this.prisma.accessLog.delete({
      where: { id },
    });
  }

  async count(filters: AccessLogFilters): Promise<number> {
    const where: any = {
      tenantId: filters.tenantId,
    };

    if (filters.memberId) {
      where.memberId = filters.memberId;
    }

    if (filters.deviceId) {
      where.deviceId = filters.deviceId;
    }

    if (filters.direction) {
      where.direction = this.toPrismaDirection(filters.direction);
    }

    if (filters.accessGranted !== undefined) {
      where.accessGranted = filters.accessGranted;
    }

    if (filters.peripheral) {
      where.peripheral = filters.peripheral;
    }

    if (filters.startDate || filters.endDate) {
      where.timestamp = {};
      if (filters.startDate) {
        where.timestamp.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.timestamp.lte = filters.endDate;
      }
    }

    return this.prisma.accessLog.count({ where });
  }

  async getLatestByMemberId(memberId: string, tenantId: string): Promise<AccessLog | null> {
    const prismaLog = await this.prisma.accessLog.findFirst({
      where: { memberId, tenantId },
      orderBy: { timestamp: 'desc' },
    });

    return prismaLog ? this.toDomain(prismaLog) : null;
  }
}
