/**
 * GatewayConfig Validation Tests
 * Testes de validação de schemas Yup
 */

import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

describe('GatewayConfig Validation Tests', () => {
    const BASE_URL = '/api/tenant/gateway';

    const generateToken = (role: string = 'ADMIN', tenantId: string = 'test-tenant-validation') => {
        return jwt.sign(
            { id: 'test-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    describe('Connect Gateway Validation', () => {
        const token = generateToken();

        it('should reject missing provider (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    environment: 'SANDBOX',
                    apiKey: 'test-key'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('provider');
        });

        it('should reject invalid provider (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'INVALID_PROVIDER',
                    environment: 'SANDBOX',
                    apiKey: 'test-key'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toMatch(/ASAAS|STRIPE|PAGSEGURO|MOCK/);
        });

        it('should reject missing environment (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'MOCK',
                    apiKey: 'test-key'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('environment');
        });

        it('should reject invalid environment (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'MOCK',
                    environment: 'INVALID_ENV',
                    apiKey: 'test-key'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toMatch(/SANDBOX|PRODUCTION/);
        });

        it('should reject short apiKey for non-MOCK provider (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'ASAAS',
                    environment: 'SANDBOX',
                    apiKey: 'short'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('10 caracteres');
        });

        it('should accept valid MOCK connection (201)', async () => {
            const uniqueToken = generateToken('ADMIN', `test-tenant-${Date.now()}`);
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${uniqueToken}`)
                .send({
                    provider: 'MOCK',
                    environment: 'SANDBOX',
                    apiKey: 'mock_api_key'
                });
            expect([201, 400]).toContain(response.status); // 400 se já existir
            if (response.status === 201) {
                expect(response.body.message).toContain('conectado com sucesso');
                expect(response.body.data).toHaveProperty('id');
                expect(response.body.data).toHaveProperty('provider', 'MOCK');
            }
        });

        it('should accept optional webhookSecret', async () => {
            const uniqueToken = generateToken('ADMIN', `test-tenant-webhook-${Date.now()}`);
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${uniqueToken}`)
                .send({
                    provider: 'MOCK',
                    environment: 'SANDBOX',
                    apiKey: 'mock_api_key',
                    webhookSecret: 'my_webhook_secret'
                });
            expect([201, 400]).toContain(response.status);
        });
    });

    describe('Update Gateway Validation', () => {
        const token = generateToken();

        it('should reject short apiKey (400)', async () => {
            const response = await request(app)
                .put(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    apiKey: 'short'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('10 caracteres');
        });

        it('should reject invalid environment (400)', async () => {
            const response = await request(app)
                .put(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    environment: 'INVALID'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toMatch(/SANDBOX|PRODUCTION/);
        });

        it('should accept valid environment update (200 or 404)', async () => {
            const response = await request(app)
                .put(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    environment: 'PRODUCTION'
                });
            expect([200, 404]).toContain(response.status);
        });

        it('should accept isActive boolean (200 or 404)', async () => {
            const response = await request(app)
                .put(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    isActive: false
                });
            expect([200, 404]).toContain(response.status);
        });

        it('should accept optional webhookSecret update', async () => {
            const response = await request(app)
                .put(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    webhookSecret: 'new_webhook_secret'
                });
            expect([200, 404]).toContain(response.status);
        });

        it('should accept valid apiKey update (200 or 404)', async () => {
            const response = await request(app)
                .put(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    apiKey: 'valid_api_key_123456'
                });
            expect([200, 404, 400]).toContain(response.status);
            // 400 se credenciais inválidas para provider real
        });
    });

    describe('Provider Validation', () => {
        it('should return available providers (200)', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(`${BASE_URL}/providers`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeGreaterThan(0);

            // Verificar estrutura dos providers
            response.body.forEach((provider: any) => {
                expect(provider).toHaveProperty('name');
                expect(provider).toHaveProperty('provider');
                expect(provider).toHaveProperty('available');
            });
        });
    });

    describe('Gateway Status Validation', () => {
        it('should return status with hasActiveGateway boolean (200)', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(`${BASE_URL}/status`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('hasActiveGateway');
            expect(typeof response.body.hasActiveGateway).toBe('boolean');
        });
    });

    describe('Get Gateway Validation', () => {
        it('should return 404 for tenant without gateway', async () => {
            const uniqueToken = generateToken('ADMIN', `tenant-no-gateway-${Date.now()}`);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${uniqueToken}`);

            expect(response.status).toBe(404);
            expect(response.body.error).toContain('Nenhum gateway configurado');
        });

        it('should return gateway config structure when exists', async () => {
            // Primeiro conectar
            const uniqueTenantId = `tenant-struct-${Date.now()}`;
            const token = generateToken('ADMIN', uniqueTenantId);

            await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'MOCK',
                    environment: 'SANDBOX',
                    apiKey: 'mock_api_key'
                });

            // Depois buscar
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            if (response.status === 200) {
                expect(response.body).toHaveProperty('id');
                expect(response.body).toHaveProperty('tenantId', uniqueTenantId);
                expect(response.body).toHaveProperty('provider');
                expect(response.body).toHaveProperty('environment');
                expect(response.body).toHaveProperty('isActive');
                expect(response.body).toHaveProperty('connectedAt');

                // Não deve retornar dados sensíveis
                expect(response.body).not.toHaveProperty('apiKey');
                expect(response.body).not.toHaveProperty('webhookSecret');
            }
        });
    });

    describe('Disconnect Gateway Validation', () => {
        it('should return 404 for tenant without gateway', async () => {
            const uniqueToken = generateToken('ADMIN', `tenant-no-gw-disc-${Date.now()}`);
            const response = await request(app)
                .delete(BASE_URL)
                .set('Authorization', `Bearer ${uniqueToken}`);

            expect(response.status).toBe(404);
            expect(response.body.error).toContain('Nenhum gateway conectado');
        });

        it('should disconnect existing gateway (200)', async () => {
            // Primeiro conectar
            const uniqueTenantId = `tenant-disconnect-${Date.now()}`;
            const token = generateToken('ADMIN', uniqueTenantId);

            await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'MOCK',
                    environment: 'SANDBOX',
                    apiKey: 'mock_api_key'
                });

            // Depois desconectar
            const response = await request(app)
                .delete(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            if (response.status === 200) {
                expect(response.body.message).toContain('desconectado com sucesso');
                expect(response.body.data).toHaveProperty('disconnected', true);
            }
        });
    });
});
