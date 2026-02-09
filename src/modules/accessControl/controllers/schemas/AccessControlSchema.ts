import * as yup from 'yup';

/**
 * Schema for syncing a member to access control devices
 */
export const SyncMemberSchema = yup.object().shape({
  memberId: yup.string().required('memberId is required'),
  tenantId: yup.string().required('tenantId is required'),
  deviceId: yup.string().optional(), // Optional - if not provided, syncs to all devices
});

/**
 * Schema for syncing all members to a device
 */
export const SyncAllMembersSchema = yup.object().shape({
  tenantId: yup.string().required('tenantId is required'),
  deviceId: yup.string().required('deviceId is required'),
});

/**
 * Schema for getting access logs
 */
export const GetAccessLogsSchema = yup.object().shape({
  tenantId: yup.string().required('tenantId is required'),
  startDate: yup.string().required('startDate is required'),
  endDate: yup.string().required('endDate is required'),
  limit: yup.number().optional().min(1).max(1000),
});
