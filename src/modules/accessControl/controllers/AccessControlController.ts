import { Response } from 'express';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';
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
   * POST /api/tenant/access-control/sync-member
   * Body: { memberId, deviceId? }
   */
  syncMember = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const tenantId = req.user?.tenantId;
      if (!tenantId) {
        return res.status(403).json({ error: 'Tenant nao identificado' });
      }

      await SyncMemberSchema.validate(req.body);

      const { memberId, deviceId } = req.body;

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
   * POST /api/tenant/access-control/sync-all-members
   * Body: { deviceId }
   */
  syncAllMembers = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const tenantId = req.user?.tenantId;
      if (!tenantId) {
        return res.status(403).json({ error: 'Tenant nao identificado' });
      }

      await SyncAllMembersSchema.validate(req.body);

      const { deviceId } = req.body;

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
   * GET /api/tenant/access-control/logs/member/:memberId?limit=50
   */
  getMemberAccessLogs = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const tenantId = req.user?.tenantId;
      if (!tenantId) {
        return res.status(403).json({ error: 'Tenant nao identificado' });
      }

      const { memberId } = req.params;
      const { limit } = req.query;

      if (!memberId) {
        return res.status(400).json({ error: 'memberId is required' });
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
   * GET /api/tenant/access-control/logs/device/:deviceId?startDate=xxx&endDate=xxx&limit=100
   */
  getDeviceAccessLogs = async (req: AuthenticatedRequest, res: Response) => {
    try {
      const tenantId = req.user?.tenantId;
      if (!tenantId) {
        return res.status(403).json({ error: 'Tenant nao identificado' });
      }

      await GetAccessLogsSchema.validate(req.query);

      const { deviceId } = req.params;
      const { startDate, endDate, limit } = req.query;

      if (!deviceId) {
        return res.status(400).json({ error: 'deviceId is required' });
      }

      const parsedStartDate = new Date(startDate as string);
      const parsedEndDate = new Date(endDate as string);
      const parsedLimit = limit ? parseInt(limit as string, 10) : 100;

      const service = getAccessControlService();
      const logs = await service.getDeviceAccessLogs(
        deviceId,
        tenantId,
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
