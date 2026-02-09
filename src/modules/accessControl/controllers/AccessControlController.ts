import { Request, Response } from 'express';
import { getAccessControlService } from '../factories/AccessControlServiceFactory';
import { ErrorHandler } from '../../../shared/errors';
import {
  SyncMemberSchema,
  GetAccessLogsSchema,
  SyncAllMembersSchema,
} from './schemas/AccessControlSchema';

/**
 * AccessControlController
 *
 * HTTP layer for access control operations.
 * Handles device management, member sync, and access logs.
 */
class AccessControlController {
  /**
   * Syncs a member to access control devices
   *
   * POST /api/access-control/sync-member
   * Body: { memberId, tenantId, deviceId? }
   */
  syncMember = async (req: Request, res: Response) => {
    try {
      await SyncMemberSchema.validate(req.body);

      const { memberId, tenantId, deviceId } = req.body;

      const service = getAccessControlService();
      await service.syncMemberToDevice(memberId, tenantId, deviceId);

      return res.status(200).json({
        success: true,
        message: 'Member synced successfully',
      });
    } catch (err: any) {
      if (err.name === 'ValidationError') {
        return res.status(400).json({
          error: err.message,
          errors: err.errors,
        });
      }
      return ErrorHandler.handle(err, res);
    }
  };

  /**
   * Syncs all members of a tenant to a device
   *
   * POST /api/access-control/sync-all-members
   * Body: { tenantId, deviceId }
   */
  syncAllMembers = async (req: Request, res: Response) => {
    try {
      await SyncAllMembersSchema.validate(req.body);

      const { tenantId, deviceId } = req.body;

      const service = getAccessControlService();
      await service.syncAllMembersToDevice(tenantId, deviceId);

      return res.status(200).json({
        success: true,
        message: 'All members synced successfully',
      });
    } catch (err: any) {
      if (err.name === 'ValidationError') {
        return res.status(400).json({
          error: err.message,
          errors: err.errors,
        });
      }
      return ErrorHandler.handle(err, res);
    }
  };

  /**
   * Gets access logs for a member
   *
   * GET /api/access-control/logs/member/:memberId?tenantId=xxx&limit=50
   */
  getMemberAccessLogs = async (req: Request, res: Response) => {
    try {
      const { memberId } = req.params;
      const { tenantId, limit } = req.query;

      if (!memberId) {
        return res.status(400).json({ error: 'memberId is required' });
      }

      if (!tenantId || typeof tenantId !== 'string') {
        return res.status(400).json({ error: 'tenantId is required' });
      }

      const parsedLimit = limit ? parseInt(limit as string, 10) : 50;

      const service = getAccessControlService();
      const logs = await service.getMemberAccessLogs(memberId, tenantId, parsedLimit);

      return res.status(200).json(logs);
    } catch (err: any) {
      return ErrorHandler.handle(err, res);
    }
  };

  /**
   * Gets access logs for a device within a date range
   *
   * GET /api/access-control/logs/device/:deviceId?tenantId=xxx&startDate=xxx&endDate=xxx&limit=100
   */
  getDeviceAccessLogs = async (req: Request, res: Response) => {
    try {
      await GetAccessLogsSchema.validate(req.query);

      const { deviceId } = req.params;
      const { tenantId, startDate, endDate, limit } = req.query;

      if (!deviceId) {
        return res.status(400).json({ error: 'deviceId is required' });
      }

      const parsedStartDate = new Date(startDate as string);
      const parsedEndDate = new Date(endDate as string);
      const parsedLimit = limit ? parseInt(limit as string, 10) : 100;

      const service = getAccessControlService();
      const logs = await service.getDeviceAccessLogs(
        deviceId,
        tenantId as string,
        parsedStartDate,
        parsedEndDate,
        parsedLimit
      );

      return res.status(200).json(logs);
    } catch (err: any) {
      if (err.name === 'ValidationError') {
        return res.status(400).json({
          error: err.message,
          errors: err.errors,
        });
      }
      return ErrorHandler.handle(err, res);
    }
  };
}

export default new AccessControlController();
