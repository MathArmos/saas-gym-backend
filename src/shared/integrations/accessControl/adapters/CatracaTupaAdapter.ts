import { IAccessControlDevice } from '../IAccessControlDevice';
import {
  AccessControlDeviceConfig,
  ConnectionResult,
  DeviceStatus,
  SyncMembersRequest,
  SyncResult,
  AccessResponseRequest,
  AccessRequestEvent,
  AccessRecord,
} from '../types';
import { CatracaTupaClient } from './clients/CatracaTupaClient';
import { CatracaEventListener } from './clients/CatracaEventListener';
import {
  CatracaTupaConfig,
  UsuarioCatraca,
  TupaAccessEvent,
  LiberarAcessoRequest,
  ResponderSolicitacaoRequest,
} from './clients/types';

/**
 * Adapter for Catraca Tupã (Proveu)
 *
 * Implements the generic IAccessControlDevice interface by translating
 * between generic domain types and Tupã-specific API formats.
 *
 * This adapter:
 * 1. Receives generic requests from the domain (AccessControlService)
 * 2. Transforms them to Tupã-specific format (serialCatraca, etc.)
 * 3. Calls the C# Bridge microservice (HTTP or SignalR)
 * 4. Transforms responses back to generic format
 * 5. Returns to the domain
 *
 * The domain layer NEVER knows about Tupã specifics.
 */
export class CatracaTupaAdapter implements IAccessControlDevice {
  private tupaClient: CatracaTupaClient;
  private eventListener: CatracaEventListener;
  private isEventListenerStarted: boolean = false;

  constructor(bridgeBaseURL: string, signalRHubURL: string) {
    this.tupaClient = new CatracaTupaClient(bridgeBaseURL);
    this.eventListener = new CatracaEventListener(signalRHubURL);
  }

  /**
   * Connects to the Tupã device
   * Transforms: Generic config → Tupã config
   */
  async connect(config: AccessControlDeviceConfig): Promise<ConnectionResult> {
    // Transform generic config to Tupã-specific config
    const tupaConfig: CatracaTupaConfig = {
      ip: config.ip,
      port: config.port,
      deviceNumber: config.deviceNumber,
      password: config.password,
      tenantId: config.tenantId,
    };

    // Call C# Bridge
    const result = await this.tupaClient.connect(tupaConfig);

    // Start SignalR event listener if not started
    if (!this.isEventListenerStarted) {
      await this.eventListener.start();
      this.isEventListenerStarted = true;
    }

    // Transform Tupã result to generic result
    return {
      success: result.success,
      deviceId: result.deviceId,
      status: result.status,
      message: result.message,
    } as ConnectionResult;
  }

  /**
   * Disconnects from the Tupã device
   */
  async disconnect(deviceId: string): Promise<void> {
    await this.tupaClient.disconnect(deviceId);

    // Optionally stop event listener
    if (this.isEventListenerStarted) {
      await this.eventListener.stop();
      this.isEventListenerStarted = false;
    }
  }

  /**
   * Gets device status
   * Transforms: Tupã status → Generic status
   */
  async getStatus(deviceId: string): Promise<DeviceStatus> {
    const tupaStatus = await this.tupaClient.getStatus(deviceId);

    // Transform Tupã status to generic status
    return {
      deviceId: tupaStatus.deviceId,
      ip: tupaStatus.ip,
      port: tupaStatus.port,
      status: tupaStatus.status,
      lastHeartbeat: tupaStatus.lastHeartbeat ? new Date(tupaStatus.lastHeartbeat) : undefined,
    } as DeviceStatus;
  }

  /**
   * Syncs members to the device
   * Transforms: Generic members → Tupã usuarios (serialCatraca, etc.)
   */
  async syncMembers(request: SyncMembersRequest): Promise<SyncResult> {
    // Transform generic members to Tupã usuarios
    const usuarios: UsuarioCatraca[] = request.members.map((member) => ({
      serialCatraca: member.serialNumber, // GENERIC → TUPÃ
      name: member.name,
      enabled: member.enabled,
      validFrom: member.validFrom?.toISOString(),
      validUntil: member.validUntil?.toISOString(),
      biometryRegistered: true, // Always true for Tupã MVP
    })) as UsuarioCatraca[];

    // Call C# Bridge
    const result = await this.tupaClient.syncUsuarios({
      deviceId: request.deviceId,
      usuarios,
    });

    // Transform Tupã result to generic result
    return {
      success: result.success,
      synced: result.synced,
      errors: result.errors.map((error) => ({
        memberId: error.serialCatraca, // TUPÃ → GENERIC
        reason: error.reason,
      })),
    };
  }

  /**
   * Responds to an access request
   * Transforms: Generic response → Tupã response
   */
  async respondAccessRequest(request: AccessResponseRequest): Promise<void> {
    // Transform generic request to Tupã request
    const tupaRequest = {
      deviceId: request.deviceId,
      action: request.action,
      requireBiometry: request.requireBiometry,
      displayText: request.displayText
        ? {
            line1: request.displayText.line1,
            line2: request.displayText.line2,
          }
        : undefined,
      releaseTime: request.releaseTime,
    } as ResponderSolicitacaoRequest;

    // Call C# Bridge
    await this.tupaClient.responderSolicitacao(tupaRequest);
  }

  /**
   * Registers a handler for access request events
   * Transforms: Tupã event → Generic event
   */
  onAccessRequested(handler: (event: AccessRequestEvent) => void): void {
    // Listen to Tupã-specific SignalR event
    this.eventListener.on<TupaAccessEvent>('OnSolicitarAcesso', (tupaEvent) => {
      // Transform Tupã event to generic event
      const genericEvent = {
        deviceId: tupaEvent.deviceId,
        serialNumber: tupaEvent.serialCatraca, // TUPÃ → GENERIC
        timestamp: new Date(tupaEvent.timestamp),
        peripheral: 'biometry', // Always biometry for Tupã
        operation: tupaEvent.operation,
        masterCard: tupaEvent.masterCard,
        biometryTemplate: tupaEvent.biometryTemplate,
      } as AccessRequestEvent;

      // Call the generic handler
      handler(genericEvent);
    });
  }

  /**
   * Retrieves access records from device logs
   * Transforms: Tupã records → Generic records
   */
  async getAccessRecords(
    deviceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<AccessRecord[]> {
    const response = await this.tupaClient.getRegistros({
      deviceId,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    });

    // Transform Tupã records to generic records
    return response.records.map((tupaRecord) => ({
      serialNumber: tupaRecord.serialCatraca, // TUPÃ → GENERIC
      timestamp: new Date(tupaRecord.timestamp),
      direction: tupaRecord.direction,
      accessGranted: tupaRecord.accessGranted,
      biometryVerified: tupaRecord.biometryVerified,
      deviceId: tupaRecord.deviceId,
    }));
  }

  /**
   * Adjusts device date/time
   */
  async adjustDateTime(deviceId: string, datetime: Date): Promise<void> {
    await this.tupaClient.ajustarDataHora({
      deviceId,
      datetime: datetime.toISOString(),
    });
  }

  /**
   * Discovers devices on the network
   */
  async discoverDevices(): Promise<
    Array<{
      ip: string;
      port: number;
      deviceNumber: number;
    }>
  > {
    const response = await this.tupaClient.localizarEquipamentos();
    return response.devices;
  }

  /**
   * Proactively grants access (for manual release, not event-based)
   * This is a Tupã-specific method, not in the generic interface
   */
  async liberarAcesso(request: LiberarAcessoRequest): Promise<void> {
    await this.tupaClient.liberarAcesso(request);
  }
}
