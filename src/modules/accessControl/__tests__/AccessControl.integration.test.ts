import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../../../app.js';
import {
  setAccessLogRepository,
  setAccessControlDevice,
  resetAccessControlFactory,
  useInMemoryRepository,
} from '../factories/AccessControlServiceFactory.js';
import { AccessLogInMemoryRepository } from '../repositories/AccessLogInMemoryRepository.js';
import { IAccessControlDevice } from '../../../shared/integrations/accessControl/IAccessControlDevice.js';
import {
  AccessControlDeviceConfig,
  ConnectionResult,
  DeviceStatus,
  SyncMembersRequest,
  SyncResult,
  AccessResponseRequest,
  AccessRequestEvent,
} from '../../../shared/integrations/accessControl/types.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Mock Access Control Device for testing
 */
class MockAccessControlDevice implements IAccessControlDevice {
  private connectedDevices: Map<string, boolean> = new Map();
  private syncedMembers: Map<string, any[]> = new Map();
  private accessRequestHandlers: Array<(event: AccessRequestEvent) => void> = [];

  async connect(config: AccessControlDeviceConfig): Promise<ConnectionResult> {
    const deviceId = `mock-device-${config.deviceNumber}`;
    this.connectedDevices.set(deviceId, true);
    return {
      success: true,
      deviceId,
      status: 'connected',
      message: 'Mock device connected successfully',
    };
  }

  async disconnect(deviceId: string): Promise<void> {
    this.connectedDevices.delete(deviceId);
  }

  async syncMembers(request: SyncMembersRequest): Promise<SyncResult> {
    this.syncedMembers.set(request.deviceId, request.members);
    return {
      success: true,
      synced: request.members.length,
      errors: [],
    };
  }

  async respondAccessRequest(request: AccessResponseRequest): Promise<void> {
    // Mock response - just log it
    console.log('Mock device response:', request);
  }

  async getStatus(deviceId: string): Promise<DeviceStatus> {
    const connected = this.connectedDevices.get(deviceId) || false;
    const status: DeviceStatus = {
      deviceId,
      ip: '127.0.0.1',
      port: 5000,
      status: connected ? 'connected' : 'disconnected',
    };

    if (connected) {
      status.lastHeartbeat = new Date();
    }

    return status;
  }

  onAccessRequested(handler: (event: AccessRequestEvent) => void): void {
    this.accessRequestHandlers.push(handler);
  }

  // Test helpers
  getSyncedMembers(deviceId: string): any[] {
    return this.syncedMembers.get(deviceId) || [];
  }

  triggerAccessRequest(event: AccessRequestEvent): void {
    this.accessRequestHandlers.forEach((handler) => handler(event));
  }
}

describe('AccessControl Integration Tests', () => {
  const BASE_URL = '/api/tenant/access-control';
  const TEST_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';
  const OTHER_TENANT_ID = '660e8400-e29b-41d4-a716-446655440099';

  const generateToken = (role: string = 'ADMIN', tenantId?: string) =>
    jwt.sign(
      { sub: 'test-user-id', email: 'admin@test.com', role, tenantId },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

  const adminToken = generateToken('ADMIN', TEST_TENANT_ID);
  const auth = { Authorization: `Bearer ${adminToken}` };

  let accessLogRepository: AccessLogInMemoryRepository;
  let mockDevice: MockAccessControlDevice;
  let testMemberId: string;
  let testDeviceId: string;

  beforeAll(async () => {
    // Setup in-memory repositories
    accessLogRepository = new AccessLogInMemoryRepository();
    mockDevice = new MockAccessControlDevice();

    useInMemoryRepository();
    setAccessLogRepository(accessLogRepository);
    setAccessControlDevice(mockDevice);

    // Create test tenant in database
    await prisma.tenant.create({
      data: {
        id: TEST_TENANT_ID,
        name: 'Test Tenant',
        slug: 'test-tenant',
        cnpj: '12345678000199',
        email: 'tenant@test.com',
        phone: '11999999999',
      },
    });

    // Create test modality in database
    const testModality = await prisma.modality.create({
      data: {
        tenantId: TEST_TENANT_ID,
        name: 'Test Modality',
        isActive: true,
      },
    });

    // Create test plan in database
    await prisma.plan.create({
      data: {
        id: '123',
        tenantId: TEST_TENANT_ID,
        name: 'Test Plan',
        description: 'Test Plan Description',
        priceCents: 10000,
        interval: 'MONTHLY',
        modalityId: testModality.id,
        isActive: true,
      },
    });

    // Create test member in database
    const testMember = await prisma.member.create({
      data: {
        tenantId: TEST_TENANT_ID,
        name: 'João Silva',
        cpf: '12345678901',
        birthDate: '1990-01-01',
        phone: '11999999999',
        email: 'joao@test.com',
        planId: '123',
        serialCatraca: '00123',
        biometriaCadastrada: true,
        status: 'ACTIVE',
        membershipStartsAt: new Date('2024-01-01'),
        membershipExpiresAt: new Date('2026-12-31'),
        paymentMethod: 'PIX',
      },
    });
    testMemberId = testMember.id;

    // Create test device
    const testDevice = await prisma.accessControlDevice.create({
      data: {
        tenantId: TEST_TENANT_ID,
        deviceId: 'mock-device-1',
        name: 'Test Device',
        ip: '127.0.0.1',
        port: 5000,
        deviceNumber: 1,
        password: 'test',
        deviceType: 'catraca-tupa',
        status: 'CONNECTED',
      },
    });
    testDeviceId = testDevice.deviceId;
  });

  beforeEach(() => {
    accessLogRepository.clear();
  });

  afterAll(async () => {
    // Cleanup test data (order matters due to foreign keys)
    await prisma.member.deleteMany({ where: { tenantId: TEST_TENANT_ID } });
    await prisma.accessControlDevice.deleteMany({ where: { tenantId: TEST_TENANT_ID } });
    await prisma.plan.deleteMany({ where: { tenantId: TEST_TENANT_ID } });
    await prisma.modality.deleteMany({ where: { tenantId: TEST_TENANT_ID } });
    await prisma.tenant.delete({ where: { id: TEST_TENANT_ID } });
    await prisma.$disconnect();
    resetAccessControlFactory();
  });

  // =========================================================================
  // POST /api/tenant/access-control/sync-member
  // =========================================================================

  describe('POST /sync-member', () => {
    it('should sync a member to device successfully', async () => {
      const response = await request(app)
        .post(`${BASE_URL}/sync-member`)
        .set(auth)
        .send({
          memberId: testMemberId,
          deviceId: testDeviceId,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Member synced successfully');

      // Verify member was synced to mock device
      const syncedMembers = mockDevice.getSyncedMembers(testDeviceId);
      expect(syncedMembers.length).toBe(1);
      expect(syncedMembers[0].serialNumber).toBe('00123');
      expect(syncedMembers[0].enabled).toBe(true);
    });

    it('should fail if member does not exist', async () => {
      const response = await request(app)
        .post(`${BASE_URL}/sync-member`)
        .set(auth)
        .send({
          memberId: 'non-existent-id',
          deviceId: testDeviceId,
        });

      expect(response.status).toBe(404);
    });

    it('should fail if memberId is missing', async () => {
      const response = await request(app)
        .post(`${BASE_URL}/sync-member`)
        .set(auth)
        .send({
          deviceId: testDeviceId,
        });

      expect(response.status).toBe(400);
    });

    it('should sync member with enabled=false if membership expired', async () => {
      // Create expired member
      const expiredMember = await prisma.member.create({
        data: {
          tenantId: TEST_TENANT_ID,
          name: 'Maria Silva',
          cpf: '98765432100',
          birthDate: '1995-05-05',
          phone: '11888888888',
          email: 'maria@test.com',
          planId: '123',
          serialCatraca: '00456',
          biometriaCadastrada: true,
          status: 'ACTIVE',
          membershipStartsAt: new Date('2024-01-01'),
          membershipExpiresAt: new Date('2024-12-31'), // Expired
          paymentMethod: 'PIX',
        },
      });

      const response = await request(app)
        .post(`${BASE_URL}/sync-member`)
        .set(auth)
        .send({
          memberId: expiredMember.id,
          deviceId: testDeviceId,
        });

      expect(response.status).toBe(200);

      const syncedMembers = mockDevice.getSyncedMembers(testDeviceId);
      const syncedMember = syncedMembers.find((m) => m.serialNumber === '00456');
      expect(syncedMember?.enabled).toBe(false);

      // Cleanup
      await prisma.member.delete({ where: { id: expiredMember.id } });
    });
  });

  // =========================================================================
  // POST /api/tenant/access-control/sync-all-members
  // =========================================================================

  describe('POST /sync-all-members', () => {
    it('should sync all members to device successfully', async () => {
      const response = await request(app)
        .post(`${BASE_URL}/sync-all-members`)
        .set(auth)
        .send({
          deviceId: testDeviceId,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('All members synced successfully');

      const syncedMembers = mockDevice.getSyncedMembers(testDeviceId);
      expect(syncedMembers.length).toBeGreaterThan(0);
    });

    it('should fail if deviceId is missing', async () => {
      const response = await request(app)
        .post(`${BASE_URL}/sync-all-members`)
        .set(auth)
        .send({});

      expect(response.status).toBe(400);
    });
  });

  // =========================================================================
  // GET /api/tenant/access-control/logs/member/:memberId
  // =========================================================================

  describe('GET /logs/member/:memberId', () => {
    beforeEach(async () => {
      // Create test access log
      await accessLogRepository.create({
        tenantId: TEST_TENANT_ID,
        memberId: testMemberId,
        deviceId: testDeviceId,
        serialNumber: '00123',
        timestamp: new Date(),
        direction: 'ENTRY',
        accessGranted: true,
        biometryVerified: true,
        peripheral: 'biometry',
      });
    });

    it('should get member access logs successfully', async () => {
      const response = await request(app)
        .get(`${BASE_URL}/logs/member/${testMemberId}`)
        .set(auth);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
      expect(response.body[0].memberId).toBe(testMemberId);
      expect(response.body[0].accessGranted).toBe(true);
    });

    it('should ignore a tenantId in the query for ADMIN and use the one from the JWT', async () => {
      const response = await request(app)
        .get(`${BASE_URL}/logs/member/${testMemberId}`)
        .query({ tenantId: OTHER_TENANT_ID })
        .set(auth);

      expect(response.status).toBe(200);
      expect(response.body.length).toBe(1);
    });

    it('should return empty array if no logs exist', async () => {
      const response = await request(app)
        .get(`${BASE_URL}/logs/member/non-existent-id`)
        .set(auth);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  // =========================================================================
  // GET /api/tenant/access-control/logs/device/:deviceId
  // =========================================================================

  describe('GET /logs/device/:deviceId', () => {
    beforeEach(async () => {
      // Create test access logs
      await accessLogRepository.create({
        tenantId: TEST_TENANT_ID,
        memberId: testMemberId,
        deviceId: testDeviceId,
        serialNumber: '00123',
        timestamp: new Date(),
        direction: 'ENTRY',
        accessGranted: true,
        biometryVerified: true,
        peripheral: 'biometry',
      });
    });

    it('should get device access logs successfully', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2027-12-31');

      const response = await request(app)
        .get(`${BASE_URL}/logs/device/${testDeviceId}`)
        .set(auth)
        .query({
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        });

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
      expect(response.body[0].deviceId).toBe(testDeviceId);
    });

    it('should fail if required query params are missing', async () => {
      const response = await request(app)
        .get(`${BASE_URL}/logs/device/${testDeviceId}`)
        .set(auth);

      expect(response.status).toBe(400);
    });
  });

  // =========================================================================
  // Autenticação e isolamento entre academias
  // =========================================================================

  describe('Security', () => {
    beforeEach(async () => {
      await accessLogRepository.create({
        tenantId: TEST_TENANT_ID,
        memberId: testMemberId,
        deviceId: testDeviceId,
        serialNumber: '00123',
        timestamp: new Date(),
        direction: 'ENTRY',
        accessGranted: true,
        biometryVerified: true,
        peripheral: 'biometry',
      });
    });

    it.each([
      ['post', '/sync-member'],
      ['post', '/sync-all-members'],
      ['get', '/logs/member/any-id'],
      ['get', '/logs/device/any-id'],
    ] as const)('should reject %s %s without token (401)', async (method, path) => {
      const response = await request(app)[method](`${BASE_URL}${path}`);

      expect(response.status).toBe(401);
    });

    it('should reject roles other than ADMIN and SUPER_ADMIN (403)', async () => {
      const response = await request(app)
        .get(`${BASE_URL}/logs/member/${testMemberId}`)
        .set('Authorization', `Bearer ${generateToken('SUPPORT', TEST_TENANT_ID)}`);

      expect(response.status).toBe(403);
    });

    it('should not return logs of another tenant', async () => {
      const response = await request(app)
        .get(`${BASE_URL}/logs/member/${testMemberId}`)
        .set('Authorization', `Bearer ${generateToken('ADMIN', OTHER_TENANT_ID)}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('should not sync a member of another tenant (404)', async () => {
      const response = await request(app)
        .post(`${BASE_URL}/sync-member`)
        .set('Authorization', `Bearer ${generateToken('ADMIN', OTHER_TENANT_ID)}`)
        .send({ memberId: testMemberId, deviceId: testDeviceId });

      expect(response.status).toBe(404);
    });

    it('should let SUPER_ADMIN choose the tenant via query', async () => {
      const response = await request(app)
        .get(`${BASE_URL}/logs/member/${testMemberId}`)
        .query({ tenantId: TEST_TENANT_ID })
        .set('Authorization', `Bearer ${generateToken('SUPER_ADMIN')}`);

      expect(response.status).toBe(200);
      expect(response.body.length).toBe(1);
    });
  });
});
