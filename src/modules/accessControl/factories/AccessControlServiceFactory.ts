import { PrismaClient } from '@prisma/client';
import { AccessControlService } from '../services/AccessControlService';
import { IAccessLogRepository } from '../repositories/IAccessLogRepository';
import { AccessLogInMemoryRepository } from '../repositories/AccessLogInMemoryRepository';
import { AccessLogPrismaRepository } from '../repositories/AccessLogPrismaRepository';
import { IAccessControlDevice } from '../../../shared/integrations/accessControl/IAccessControlDevice';
import AccessControlDeviceFactory, {
  AccessControlDeviceType,
} from '../../../shared/integrations/accessControl/AccessControlDeviceFactory';

const prisma = new PrismaClient();

/**
 * AccessControlServiceFactory
 *
 * Singleton factory for AccessControlService with dependency injection.
 * Supports both InMemory (tests) and Prisma (production) repositories.
 * Allows custom device adapter injection for testing.
 */

// Singleton instances
let _accessControlService: AccessControlService | null = null;
let _accessLogRepository: IAccessLogRepository | null = null;
let _accessControlDevice: IAccessControlDevice | null = null;
let _useInMemory: boolean = false;

/**
 * Gets the access log repository (singleton)
 */
export const getAccessLogRepository = (): IAccessLogRepository => {
  if (!_accessLogRepository) {
    _accessLogRepository = _useInMemory
      ? new AccessLogInMemoryRepository()
      : new AccessLogPrismaRepository(prisma);
  }
  return _accessLogRepository;
};

/**
 * Gets the access control device adapter (singleton)
 */
export const getAccessControlDevice = (): IAccessControlDevice => {
  if (!_accessControlDevice) {
    // Get config from environment variables
    const deviceType = (process.env.ACCESS_CONTROL_DEVICE_TYPE ||
      'catraca-tupa') as AccessControlDeviceType;
    const bridgeUrl = process.env.ACCESS_CONTROL_BRIDGE_URL || 'http://localhost:5000';

    _accessControlDevice = AccessControlDeviceFactory.create({
      deviceType,
      bridgeUrl,
    });
  }
  return _accessControlDevice;
};

/**
 * Gets the access control service (singleton)
 */
export const getAccessControlService = (): AccessControlService => {
  if (!_accessControlService) {
    const accessLogRepository = getAccessLogRepository();
    const accessControlDevice = getAccessControlDevice();

    _accessControlService = new AccessControlService(
      accessLogRepository,
      accessControlDevice,
      prisma
    );
  }
  return _accessControlService;
};

// ============================================================================
// TEST UTILITIES
// ============================================================================

/**
 * Sets a custom access log repository (for testing)
 */
export const setAccessLogRepository = (repository: IAccessLogRepository): void => {
  _accessLogRepository = repository;
  _accessControlService = null; // Reset service to use new repository
};

/**
 * Sets a custom access control device adapter (for testing)
 */
export const setAccessControlDevice = (device: IAccessControlDevice): void => {
  _accessControlDevice = device;
  _accessControlService = null; // Reset service to use new device
};

/**
 * Switches to InMemory repository (for testing)
 */
export const useInMemoryRepository = (): void => {
  _useInMemory = true;
  _accessLogRepository = null;
  _accessControlService = null;
};

/**
 * Switches to Prisma repository (production)
 */
export const usePrismaRepository = (): void => {
  _useInMemory = false;
  _accessLogRepository = null;
  _accessControlService = null;
};

/**
 * Resets all singletons (for testing)
 */
export const resetAccessControlFactory = (): void => {
  _accessControlService = null;
  _accessLogRepository = null;
  _accessControlDevice = null;
  _useInMemory = false;
};
