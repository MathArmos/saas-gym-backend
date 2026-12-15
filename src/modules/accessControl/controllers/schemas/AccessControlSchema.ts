import * as yup from 'yup';

/**
 * O tenantId não vem do body nem da query: o resolveTenantId o tira do JWT
 * (ou da query, só para SUPER_ADMIN) e o controller o lê de req.user.
 */

/**
 * Schema for syncing a member to access control devices
 */
export const SyncMemberSchema = yup.object().shape({
  memberId: yup.string().required('memberId is required'),
  deviceId: yup.string().optional(), // Optional - if not provided, syncs to all devices
});

/**
 * Schema for syncing all members to a device
 */
export const SyncAllMembersSchema = yup.object().shape({
  deviceId: yup.string().required('deviceId is required'),
});

/**
 * Schema for getting access logs
 */
export const GetAccessLogsSchema = yup.object().shape({
  startDate: yup.string().required('startDate is required'),
  endDate: yup.string().required('endDate is required'),
  limit: yup.number().optional().min(1).max(1000),
});
