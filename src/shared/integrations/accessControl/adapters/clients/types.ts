/**
 * Types specific to Catraca Tupã (Proveu)
 * These types match the C# Bridge API contract
 * They use Tupã-specific naming (serialCatraca, etc.)
 */

/**
 * Configuration for Tupã device connection
 */
export interface CatracaTupaConfig {
  ip: string;
  port: number;
  deviceNumber: number;
  password: string;
  tenantId: string;
}

/**
 * Connection response from C# Bridge
 */
export interface CatracaTupaConnectionResult {
  success: boolean;
  deviceId: string;
  status: 'connected' | 'disconnected' | 'error';
  message?: string;
}

/**
 * Device status from C# Bridge
 */
export interface CatracaTupaStatus {
  deviceId: string;
  ip: string;
  port: number;
  status: 'connected' | 'disconnected' | 'error';
  lastHeartbeat: string; // ISO date string
}

/**
 * User data for Tupã sync (specific format)
 */
export interface UsuarioCatraca {
  serialCatraca: string; // Tupã-specific: serial number for biometry
  name: string;
  enabled: boolean;
  validFrom?: string; // ISO date string
  validUntil?: string; // ISO date string
  biometryRegistered: boolean; // Always true for Tupã MVP
}

/**
 * Sync users request payload
 */
export interface SyncUsuariosRequest {
  deviceId: string;
  usuarios: UsuarioCatraca[];
}

/**
 * Sync result from C# Bridge
 */
export interface SyncUsuariosResult {
  success: boolean;
  synced: number;
  errors: Array<{
    serialCatraca: string;
    reason: string;
  }>;
}

/**
 * Display text for Tupã device screen
 */
export interface TupaDisplayText {
  line1: string;
  line2: string;
}

/**
 * Request to grant access on Tupã device
 */
export interface LiberarAcessoRequest {
  deviceId: string;
  memberId: string;
  requireBiometry: boolean;
  displayText?: TupaDisplayText;
  releaseTime?: number; // seconds
}

/**
 * Response to access request
 */
export interface ResponderSolicitacaoRequest {
  deviceId: string;
  action: 'grant' | 'deny';
  requireBiometry?: boolean;
  displayText?: TupaDisplayText;
  releaseTime?: number; // seconds
}

/**
 * Access event from Tupã (SignalR event: OnSolicitarAcesso)
 * Triggered when someone scans biometry on the device
 */
export interface TupaAccessEvent {
  deviceId: string;
  serialCatraca: string; // Biometry ID identified by the device
  peripheral: 'biometry'; // Always biometry for Tupã MVP
  operation: 'entry' | 'exit';
  timestamp: string; // ISO date string
  masterCard: boolean;
  biometryTemplate?: string; // Raw biometry data (if needed)
}

/**
 * Access record from Tupã logs
 */
export interface TupaAccessRecord {
  serialCatraca: string;
  timestamp: string; // ISO date string
  direction: 'entry' | 'exit';
  accessGranted: boolean;
  biometryVerified: boolean; // Always true for Tupã
  deviceId: string;
}

/**
 * Get records request
 */
export interface GetRecordsRequest {
  deviceId: string;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
}

/**
 * Get records response
 */
export interface GetRecordsResponse {
  success: boolean;
  deviceId: string;
  totalRecords: number;
  records: TupaAccessRecord[];
}

/**
 * Adjust date/time request
 */
export interface AjustarDataHoraRequest {
  deviceId: string;
  datetime: string; // ISO date string
}

/**
 * Discover devices response
 */
export interface DiscoverDevicesResponse {
  success: boolean;
  devices: Array<{
    ip: string;
    port: number;
    deviceNumber: number;
  }>;
}

/**
 * Generic API response from C# Bridge
 */
export interface TupaApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
}
