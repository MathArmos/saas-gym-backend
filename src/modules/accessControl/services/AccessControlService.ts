import { IAccessLogRepository } from '../repositories/IAccessLogRepository';
import { IAccessControlDevice } from '../../../shared/integrations/accessControl/IAccessControlDevice';
import {
  AccessRequestEvent,
  AccessResponseRequest,
  MemberToSync,
  SyncMembersRequest,
} from '../../../shared/integrations/accessControl/types';
import { CreateAccessLog } from '../models/AccessLog';
import { NotFoundError, ValidationError } from '../../../shared/errors';
import { PrismaClient, MemberStatus } from '@prisma/client';

/**
 * AccessControlService
 *
 * Business logic for access control operations.
 * This service is GENERIC and does not depend on specific vendors (Tupã, Henry, etc.)
 * It uses IAccessControlDevice interface for device communication.
 *
 * Responsibilities:
 * - Handle access requests from devices (validate member, grant/deny access)
 * - Sync members to access control devices
 * - Log all access attempts
 * - Validate member status and subscription validity
 */
export class AccessControlService {
  constructor(
    private readonly accessLogRepository: IAccessLogRepository,
    private readonly accessControlDevice: IAccessControlDevice,
    private readonly prisma: PrismaClient
  ) {}

  /**
   * Handles an access request event from the device
   *
   * Flow:
   * 1. Device triggers event when member uses biometry/card
   * 2. Backend validates member status and subscription
   * 3. Backend responds to device with grant/deny
   * 4. Backend logs the access attempt
   *
   * @param event - Access request event from device
   */
  async handleAccessRequest(event: AccessRequestEvent): Promise<void> {
    const { deviceId, serialNumber, timestamp, peripheral, operation } = event;

    // Find device to get tenantId
    const device = await this.prisma.accessControlDevice.findUnique({
      where: { deviceId },
    });

    if (!device) {
      throw new NotFoundError(`Device ${deviceId} not found`);
    }

    const tenantId = device.tenantId;

    // Find member by serialNumber (serialCatraca)
    const member = await this.prisma.member.findFirst({
      where: {
        serialCatraca: serialNumber,
        tenantId,
      },
      include: {
        plan: true,
      },
    });

    // Validate access
    const validation = await this.validateMemberAccess(member, serialNumber, tenantId);

    // Respond to device
    const response = {
      deviceId,
      action: validation.granted ? 'grant' : 'deny',
      displayText: validation.displayText,
      releaseTime: validation.granted ? 5 : undefined, // 5 seconds if granted
    } as AccessResponseRequest;

    await this.accessControlDevice.respondAccessRequest(response);

    // Log access attempt
    if (member) {
      const accessLog = {
        tenantId,
        memberId: member.id,
        deviceId,
        serialNumber,
        timestamp,
        direction: operation === 'entry' ? 'ENTRY' : 'EXIT',
        accessGranted: validation.granted,
        biometryVerified: peripheral === 'biometry',
        peripheral,
        reason: validation.reason,
      } as CreateAccessLog;

      await this.accessLogRepository.create(accessLog);
    }
  }

  /**
   * Validates if a member has access permission
   *
   * Validation rules:
   * 1. Member must exist
   * 2. Member must have biometry registered (biometriaCadastrada = true)
   * 3. Member status must be ACTIVE
   * 4. Membership must be valid (not expired)
   *
   * @param member - Member to validate
   * @param serialNumber - Serial number from device
   * @param tenantId - Tenant ID
   * @returns Validation result with granted status, reason, and display text
   */
  private async validateMemberAccess(
    member: any | null,
    serialNumber: string,
    tenantId: string
  ): Promise<{
    granted: boolean;
    reason?: string;
    displayText: { line1: string; line2: string };
  }> {
    // Member not found
    if (!member) {
      return {
        granted: false,
        reason: 'member_not_found',
        displayText: {
          line1: 'Acesso Negado',
          line2: 'Cadastro não encontrado',
        },
      };
    }

    // Biometry not registered
    if (!member.biometriaCadastrada) {
      return {
        granted: false,
        reason: 'biometry_not_registered',
        displayText: {
          line1: 'Acesso Negado',
          line2: 'Biometria não cadastrada',
        },
      };
    }

    // Member status not ACTIVE
    if (member.status !== MemberStatus.ACTIVE) {
      return {
        granted: false,
        reason: 'member_inactive',
        displayText: {
          line1: 'Acesso Negado',
          line2: 'Cadastro inativo',
        },
      };
    }

    // Check membership validity
    const now = new Date();

    if (member.membershipExpiresAt && member.membershipExpiresAt < now) {
      return {
        granted: false,
        reason: 'membership_expired',
        displayText: {
          line1: 'Acesso Negado',
          line2: 'Plano vencido',
        },
      };
    }

    if (member.membershipStartsAt && member.membershipStartsAt > now) {
      return {
        granted: false,
        reason: 'membership_not_started',
        displayText: {
          line1: 'Acesso Negado',
          line2: 'Plano ainda não iniciado',
        },
      };
    }

    // Access granted
    return {
      granted: true,
      displayText: {
        line1: 'Bem-vindo!',
        line2: member.name.split(' ')[0], // First name only
      },
    };
  }

  /**
   * Syncs a member to the access control device
   *
   * This is called:
   * - After biometry is registered
   * - After payment is received (webhook)
   * - When membership status changes
   *
   * @param memberId - Member ID to sync
   * @param tenantId - Tenant ID
   * @param deviceId - Device ID to sync to (optional, syncs to all devices if not provided)
   */
  async syncMemberToDevice(
    memberId: string,
    tenantId: string,
    deviceId?: string
  ): Promise<void> {
    // Find member
    const member = await this.prisma.member.findFirst({
      where: {
        id: memberId,
        tenantId,
      },
      include: {
        plan: true,
      },
    });

    if (!member) {
      throw new NotFoundError(`Member ${memberId} not found`);
    }

    // Member must have serialCatraca
    if (!member.serialCatraca) {
      throw new ValidationError(
        'Member does not have serialCatraca. Generate serial number first.'
      );
    }

    // Determine if access should be enabled
    const now = new Date();
    const enabled =
      member.biometriaCadastrada === true &&
      member.status === MemberStatus.ACTIVE &&
      (!member.membershipExpiresAt || member.membershipExpiresAt >= now) &&
      (!member.membershipStartsAt || member.membershipStartsAt <= now);

    // Prepare member data for sync
    const memberToSync = {
      memberId: member.id,
      serialNumber: member.serialCatraca,
      name: member.name,
      enabled,
      validFrom: member.membershipStartsAt || undefined,
      validUntil: member.membershipExpiresAt || undefined,
    } as MemberToSync;

    // Get devices to sync
    const devices = deviceId
      ? await this.prisma.accessControlDevice.findMany({
          where: { deviceId, tenantId },
        })
      : await this.prisma.accessControlDevice.findMany({
          where: { tenantId },
        });

    if (devices.length === 0) {
      throw new NotFoundError(
        deviceId
          ? `Device ${deviceId} not found`
          : `No devices found for tenant ${tenantId}`
      );
    }

    // Sync to each device
    for (const device of devices) {
      const syncRequest: SyncMembersRequest = {
        deviceId: device.deviceId,
        members: [memberToSync],
      };

      await this.accessControlDevice.syncMembers(syncRequest);
    }
  }

  /**
   * Syncs all members of a tenant to a device
   *
   * Useful for:
   * - Initial device setup
   * - Full resync after device reset
   *
   * @param tenantId - Tenant ID
   * @param deviceId - Device ID to sync to
   */
  async syncAllMembersToDevice(tenantId: string, deviceId: string): Promise<void> {
    // Find device
    const device = await this.prisma.accessControlDevice.findFirst({
      where: {
        deviceId,
        tenantId,
      },
    });

    if (!device) {
      throw new NotFoundError(`Device ${deviceId} not found`);
    }

    // Find all members with serialCatraca and biometry registered
    const members = await this.prisma.member.findMany({
      where: {
        tenantId,
        serialCatraca: { not: null },
        biometriaCadastrada: true,
      },
      include: {
        plan: true,
      },
    });

    if (members.length === 0) {
      return; // Nothing to sync
    }

    // Prepare members for sync
    const now = new Date();
    const membersToSync = members.map((member) => {
      const enabled =
        member.status === MemberStatus.ACTIVE &&
        (!member.membershipExpiresAt || member.membershipExpiresAt >= now) &&
        (!member.membershipStartsAt || member.membershipStartsAt <= now);

      return {
        memberId: member.id,
        serialNumber: member.serialCatraca!,
        name: member.name,
        enabled,
        validFrom: member.membershipStartsAt || undefined,
        validUntil: member.membershipExpiresAt || undefined,
      };
    }) as MemberToSync[];

    // Sync all members
    const syncRequest: SyncMembersRequest = {
      deviceId,
      members: membersToSync,
    };

    await this.accessControlDevice.syncMembers(syncRequest);
  }

  /**
   * Gets access logs for a member
   *
   * @param memberId - Member ID
   * @param tenantId - Tenant ID
   * @param limit - Maximum number of logs to return
   * @returns Array of access logs
   */
  async getMemberAccessLogs(
    memberId: string,
    tenantId: string,
    limit: number = 50
  ): Promise<any[]> {
    return this.accessLogRepository.findByMemberId(memberId, tenantId, limit);
  }

  /**
   * Gets access logs for a device within a date range
   *
   * @param deviceId - Device ID
   * @param tenantId - Tenant ID
   * @param startDate - Start date
   * @param endDate - End date
   * @param limit - Maximum number of logs to return
   * @returns Array of access logs
   */
  async getDeviceAccessLogs(
    deviceId: string,
    tenantId: string,
    startDate: Date,
    endDate: Date,
    limit: number = 100
  ): Promise<any[]> {
    const logs = await this.accessLogRepository.findByDateRange(
      tenantId,
      startDate,
      endDate,
      limit
    );

    // Filter by deviceId
    return logs.filter((log) => log.deviceId === deviceId);
  }
}
