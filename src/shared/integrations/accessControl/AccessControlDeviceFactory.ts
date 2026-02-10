/**
 * Access Control Device Factory
 *
 * Creates instances of access control device adapters based on device type.
 * This factory implements the Adapter Pattern, allowing the system to work
 * with different access control vendors (Tupã, Henry, etc.) through a common interface.
 *
 * To add a new vendor:
 * 1. Create a new adapter implementing IAccessControlDevice
 * 2. Add the vendor type to AccessControlDeviceType
 * 3. Update the create() method to instantiate the new adapter
 */

import { IAccessControlDevice } from './IAccessControlDevice';
import { CatracaTupaAdapter } from './adapters/CatracaTupaAdapter';

export type AccessControlDeviceType = 'catraca-tupa' | 'henry' | 'mock';

export interface AccessControlDeviceConfig {
  deviceType: AccessControlDeviceType;
  bridgeUrl: string; // URL of the C# bridge microservice (e.g., http://localhost:5000)
}

class AccessControlDeviceFactory {
  /**
   * Creates an instance of access control device adapter based on device type
   *
   * @param config - Device configuration (type and bridge URL)
   * @returns Instance implementing IAccessControlDevice interface
   */
  static create(config: AccessControlDeviceConfig): IAccessControlDevice {
    const { deviceType, bridgeUrl } = config;

    switch (deviceType) {
      case 'catraca-tupa':
        // SignalR hub is typically at /hubs/catraca on the same bridge server
        const signalRHubURL = `${bridgeUrl}/hubs/catraca`;
        return new CatracaTupaAdapter(bridgeUrl, signalRHubURL);

      case 'henry':
        // TODO: Implement HenryAdapter when needed
        throw new Error('Henry adapter not implemented yet. Contributions are welcome!');

      case 'mock':
        // TODO: Implement MockAccessControlDevice for tests
        throw new Error('Mock adapter not implemented yet. Use catraca-tupa with mock bridge.');

      default:
        throw new Error(`Unsupported device type: ${deviceType}`);
    }
  }

  /**
   * Checks if a device type is available/implemented
   *
   * @param deviceType - Device type to check
   * @returns true if the device type is implemented
   */
  static isDeviceTypeAvailable(deviceType: AccessControlDeviceType): boolean {
    const availableTypes: AccessControlDeviceType[] = ['catraca-tupa'];
    return availableTypes.includes(deviceType);
  }

  /**
   * Returns list of available device types
   *
   * @returns Array of device types with metadata
   */
  static getAvailableDeviceTypes(): Array<{
    deviceType: AccessControlDeviceType;
    name: string;
    available: boolean;
    description: string;
  }> {
    return [
      {
        deviceType: 'catraca-tupa',
        name: 'Catraca Tupã',
        available: true,
        description: 'Proveu/Tupã turnstile with biometry support',
      },
      {
        deviceType: 'henry',
        name: 'Henry',
        available: false,
        description: 'Henry facial recognition (coming soon)',
      },
      {
        deviceType: 'mock',
        name: 'Mock (Testing)',
        available: false,
        description: 'Mock adapter for development and testing (coming soon)',
      },
    ];
  }
}

export default AccessControlDeviceFactory;
