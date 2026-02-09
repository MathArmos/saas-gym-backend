import {
  AccessControlDeviceConfig,
  ConnectionResult,
  DeviceStatus,
  SyncMembersRequest,
  SyncResult,
  AccessResponseRequest,
  AccessRequestEvent,
  AccessRecord,
} from './types';

/**
 * Generic interface for Access Control Devices
 *
 * This interface provides an abstraction layer for different access control devices
 * (turnstiles, biometric readers, card readers, facial recognition, etc.).
 *
 * The domain layer (AccessControlService) depends ONLY on this interface,
 * NOT on specific vendor implementations.
 *
 * To support a new vendor:
 * 1. Create a new adapter class implementing this interface
 * 2. Update the factory to instantiate the new adapter
 * 3. Update .env to specify which adapter to use
 *
 * Example implementations:
 * - CatracaTupaAdapter (Proveu/Tupã turnstile with biometry)
 * - HenryAdapter (Henry face recognition)
 * - CardReaderAdapter (generic RFID/NFC card reader)
 */
export interface IAccessControlDevice {
  /**
   * Establishes connection with the access control device
   *
   * @param config - Device connection configuration (IP, port, credentials, etc.)
   * @returns Connection result with deviceId and status
   */
  connect(config: AccessControlDeviceConfig): Promise<ConnectionResult>;

  /**
   * Disconnects from the access control device
   *
   * @param deviceId - Unique identifier of the device to disconnect
   */
  disconnect(deviceId: string): Promise<void>;

  /**
   * Synchronizes members list with the access control device
   *
   * This sends the full or partial list of authorized members to the device.
   * The device stores this list locally for offline access validation.
   *
   * @param request - Members to sync (with serialNumber, name, validity dates, etc.)
   * @returns Sync result with count and any errors
   */
  syncMembers(request: SyncMembersRequest): Promise<SyncResult>;

  /**
   * Responds to an access request from the device
   *
   * Used in "online mode" where device requests backend permission before granting access.
   * The backend validates member status and responds with grant/deny.
   *
   * @param request - Response with action (grant/deny), display text, biometry requirement
   */
  respondAccessRequest(request: AccessResponseRequest): Promise<void>;

  /**
   * Gets current status of the device
   *
   * @param deviceId - Unique identifier of the device
   * @returns Device status (connected, disconnected, error) and last heartbeat
   */
  getStatus(deviceId: string): Promise<DeviceStatus>;

  /**
   * Registers a handler for access request events
   *
   * The device triggers this event when someone requests access (card tap, biometry scan, etc.).
   * The handler receives the event and can validate/respond accordingly.
   *
   * This is typically used for real-time access validation.
   *
   * @param handler - Callback function to handle access request events
   */
  onAccessRequested(handler: (event: AccessRequestEvent) => void): void;

  /**
   * Retrieves access records from device logs
   *
   * Collects historical access records (entries/exits) from the device.
   * Useful for attendance tracking and audit logs.
   *
   * @param deviceId - Unique identifier of the device
   * @param startDate - Start date for log collection
   * @param endDate - End date for log collection
   * @returns Array of access records
   */
  getAccessRecords?(
    deviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<AccessRecord[]>;

  /**
   * Adjusts device date/time
   *
   * Ensures device clock is synchronized with backend.
   * Important for accurate access logs timestamps.
   *
   * @param deviceId - Unique identifier of the device
   * @param datetime - Date/time to set on the device
   */
  adjustDateTime?(deviceId: string, datetime: Date): Promise<void>;

  /**
   * Discovers devices on the network
   *
   * Scans the network to find available access control devices.
   * Useful for initial setup and device discovery.
   *
   * @returns Array of discovered devices with IP, port, etc.
   */
  discoverDevices?(): Promise<
    Array<{
      ip: string;
      port: number;
      deviceNumber: number;
    }>
  >;
}
