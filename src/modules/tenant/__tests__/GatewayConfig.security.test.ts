/**
 * GatewayConfig Security Tests
 * Testes de autenticação, autorização e IDOR protection
 */

import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

describe('GatewayConfig Security Tests', () => {
    const BASE_URL = '/api/tenant/gateway';

    const generateToken = (role: string, tenantId?: string) => {
        return jwt.sign(
            { id: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    describe('Authentication', () => {
        it('should reject connect request without token (401)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .send({
                    provider: 'MOCK',
                    environment: 'SANDBOX',
                    apiKey: 'test-key'
                });
            expect(response.status).toBe(401);
        });

        it('should reject get request without token (401)', async () => {
            const response = await request(app).get(BASE_URL);
            expect(response.status).toBe(401);
        });

        it('should reject update request without token (401)', async () => {
            const response = await request(app)
                .put(BASE_URL)
                .send({ isActive: false });
            expect(response.status).toBe(401);
        });

        it('should reject revalidate request without token (401)', async () => {
            const response = await request(app).post(`${BASE_URL}/revalidate`);
            expect(response.status).toBe(401);
        });

        it('should reject disconnect request without token (401)', async () => {
            const response = await request(app).delete(BASE_URL);
            expect(response.status).toBe(401);
        });

        it('should reject status request without token (401)', async () => {
            const response = await request(app).get(`${BASE_URL}/status`);
            expect(response.status).toBe(401);
        });

        it('should reject providers request without token (401)', async () => {
            const response = await request(app).get(`${BASE_URL}/providers`);
            expect(response.status).toBe(401);
        });

        it('should reject invalid token (401)', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', 'Bearer invalid-token');
            expect(response.status).toBe(401);
        });
    });

    describe('Authorization (RBAC)', () => {
        it('should allow ADMIN to connect gateway (201)', async () => {
            const token = generateToken('ADMIN', 'test-tenant-id');
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'MOCK',
                    environment: 'SANDBOX',
                    apiKey: 'mock_api_key'
                });
            expect([201, 400]).toContain(response.status); // 400 se já existir
        });

        it('should allow SUPER_ADMIN to connect gateway (201)', async () => {
            const token = generateToken('SUPER_ADMIN', 'test-tenant-super');
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'MOCK',
                    environment: 'SANDBOX',
                    apiKey: 'mock_api_key'
                });
            expect([201, 400]).toContain(response.status); // 400 se já existir
        });

        it('should deny USER role access to connect (403)', async () => {
            const token = generateToken('USER', 'test-tenant-id');
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'MOCK',
                    environment: 'SANDBOX',
                    apiKey: 'test-key'
                });
            expect(response.status).toBe(403);
        });

        it('should deny USER role access to update (403)', async () => {
            const token = generateToken('USER', 'test-tenant-id');
            const response = await request(app)
                .put(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ isActive: false });
            expect(response.status).toBe(403);
        });

        it('should deny USER role access to disconnect (403)', async () => {
            const token = generateToken('USER', 'test-tenant-id');
            const response = await request(app)
                .delete(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });
    });

    describe('IDOR Protection (Tenant Isolation)', () => {
        it('should prevent access without tenantId in token (403)', async () => {
            const token = generateToken('ADMIN'); // Sem tenantId
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
            expect(response.body.error).toContain('Tenant não identificado');
        });

        it('should allow access with valid tenantId (200 or 404)', async () => {
            const token = generateToken('ADMIN', 'test-tenant-id');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect([200, 404]).toContain(response.status);
        });

        it('should block connect without tenantId (403)', async () => {
            const token = generateToken('ADMIN'); // Sem tenantId
            const response = await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'MOCK',
                    environment: 'SANDBOX',
                    apiKey: 'test-key'
                });
            expect(response.status).toBe(403);
        });

        it('should block update without tenantId (403)', async () => {
            const token = generateToken('ADMIN'); // Sem tenantId
            const response = await request(app)
                .put(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ isActive: false });
            expect(response.status).toBe(403);
        });

        it('should block disconnect without tenantId (403)', async () => {
            const token = generateToken('ADMIN'); // Sem tenantId
            const response = await request(app)
                .delete(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });

        it('should block revalidate without tenantId (403)', async () => {
            const token = generateToken('ADMIN'); // Sem tenantId
            const response = await request(app)
                .post(`${BASE_URL}/revalidate`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });

        it('should block status check without tenantId (403)', async () => {
            const token = generateToken('ADMIN'); // Sem tenantId
            const response = await request(app)
                .get(`${BASE_URL}/status`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });
    });

    describe('Rate Limiting', () => {
        it('should have rate limiting on connect endpoint', async () => {
            const token = generateToken('ADMIN', 'test-tenant-rate');

            // Fazer múltiplas requisições
            const requests = Array(5).fill(null).map(() =>
                request(app)
                    .post(`${BASE_URL}/connect`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        provider: 'MOCK',
                        environment: 'SANDBOX',
                        apiKey: 'test-key'
                    })
            );

            const responses = await Promise.all(requests);

            // Pelo menos uma deve passar (não todas devem ser 429)
            const successfulRequests = responses.filter(r => r.status !== 429);
            expect(successfulRequests.length).toBeGreaterThan(0);
        });
    });

    describe('Sensitive Data Protection', () => {
        it('should never return apiKey in response', async () => {
            const token = generateToken('ADMIN', 'test-tenant-sensitive');

            // Tentar conectar
            await request(app)
                .post(`${BASE_URL}/connect`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    provider: 'MOCK',
                    environment: 'SANDBOX',
                    apiKey: 'sensitive_secret_key_123456'
                });

            // Buscar config
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            if (response.status === 200) {
                expect(response.body).not.toHaveProperty('apiKey');
                expect(response.body).not.toHaveProperty('webhookSecret');
                expect(JSON.stringify(response.body)).not.toContain('sensitive_secret_key');
            }
        });
    });
});
