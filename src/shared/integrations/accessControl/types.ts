/**
 * Generic types for Access Control Device integration
 * These types are NOT specific to any vendor (Tupã, Henry, etc.)
 * They provide an abstraction layer for different access control devices
 */

/**
 * Configuration to connect to an access control device
 */
export interface AccessControlDeviceConfig {
  ip: string;
  port: number;
  deviceNumber: number;
  password: string;
  tenantId: string;
}

/**
 * Result of connection attempt
 */
export interface ConnectionResult {
  success: boolean;
  deviceId: string;
  status: 'connected' | 'disconnected' | 'error';
  message?: string;
}

/**
 * Status of an access control device
 */
export interface DeviceStatus {
  deviceId: string;
  ip: string;
  port: number;
  status: 'connected' | 'disconnected' | 'error';
  lastHeartbeat?: Date;
}

/**
 * Member data to sync with access control device
 */
export interface MemberToSync {
  memberId: string;
  serialNumber: string; // Generic identifier (can be card, biometry ID, QR code, etc.)
  name: string;
  enabled: boolean;
  validFrom?: Date;
  validUntil?: Date;
}

/**
 * Request to sync members with access control device
 */
export interface SyncMembersRequest {
  deviceId: string;
  members: MemberToSync[];
}

/**
 * Result of sync operation
 */
export interface SyncResult {
  success: boolean;
  synced: number;
  errors: Array<{
    memberId: string;
    reason: string;
  }>;
}

/**
 * Request to respond to an access request
 */
export interface AccessResponseRequest {
  deviceId: string;
  action: 'grant' | 'deny';
  requireBiometry?: boolean;
  displayText?: {
    line1: string;
    line2: string;
  };
  releaseTime?: number; // in seconds
}

/**
 * Event triggered when someone requests access
 */
export interface AccessRequestEvent {
  deviceId: string;
  serialNumber: string; // Identifier captured (card number, biometry ID, QR code, etc.)
  timestamp: Date;
  peripheral: 'card' | 'biometry' | 'facial' | 'qrcode' | 'keyboard';
  operation?: 'entry' | 'exit';
  masterCard?: boolean;
  biometryTemplate?: string;
}

/**
 * Access record from device logs
 */
export interface AccessRecord {
  serialNumber: string;
  timestamp: Date;
  direction: 'entry' | 'exit';
  accessGranted: boolean;
  biometryVerified: boolean;
  deviceId: string;
}

/**
 * Display text configuration for device screen
 */
export interface DisplayText {
  line1: string;
  line2: string;
}
