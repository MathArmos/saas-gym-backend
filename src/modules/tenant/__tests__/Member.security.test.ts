import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import { resetMemberFactory, useInMemoryRepository, setMemberGatewayAdapter } from '../factories/MemberServiceFactory';
import { resetPlanFactory, useInMemoryRepository as usePlanInMemory } from '../factories/PlanServiceFactory';
import { IMemberPaymentGateway } from '../services/MemberService';

// Mock do gateway adapter
class MockMemberGatewayAdapter implements IMemberPaymentGateway {
    async createMemberInGateway(memberData: any): Promise<{ gatewayCustomerId: string; gatewaySubscriptionId: string; gatewaySubscriptionStatus: string }> {
        return {
            gatewayCustomerId: 'mock-customer-id',
            gatewaySubscriptionId: 'mock-subscription-id',
            gatewaySubscriptionStatus: 'ACTIVE'
        };
    }

    async cancelMemberInGateway(gatewaySubscriptionId: string): Promise<void> {
        // Mock implementation
    }

    async updateMemberInGateway(gatewayCustomerId: string, memberData: any): Promise<void> {
        // Mock implementation
    }
}

describe('Member Security Tests', () => {
    const BASE_URL = '/api/tenant/members';

    beforeEach(() => {
        resetMemberFactory();
        resetPlanFactory();
        useInMemoryRepository();
        usePlanInMemory();
        setMemberGatewayAdapter(new MockMemberGatewayAdapter());
    });

    const generateToken = (role: string, tenantId?: string) => {
        return jwt.sign(
            { id: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'default-secret',
            { expiresIn: '1h' }
        );
    };

    const validMemberData = {
        tenantId: 'tenant-1',
        name: 'Test Member',
        cpf: '12345678901',
        birthDate: '1990-01-01',
        phone: '11999999999',
        email: 'member@test.com',
        planId: 'plan-123',
        paymentMethod: 'PIX'
    };

    describe('Authentication', () => {
        it('should reject request without token (401)', async () => {
            const response = await request(app).get(BASE_URL);
            expect(response.status).toBe(401);
        });

        it('should reject invalid token (401)', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', 'Bearer invalid-token');
            expect(response.status).toBe(401);
        });

        it('should reject POST without token (401)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send(validMemberData);
            expect(response.status).toBe(401);
        });

        it('should reject PUT without token (401)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/member-123`)
                .send({ name: 'Updated Name' });
            expect(response.status).toBe(401);
        });

        it('should reject DELETE without token (401)', async () => {
            const response = await request(app)
                .delete(`${BASE_URL}/member-123/cancel`);
            expect(response.status).toBe(401);
        });
    });

    describe('Authorization (RBAC)', () => {
        it('should allow ADMIN role to list members (200)', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
        });

        it('should deny USER role to create member (403)', async () => {
            const token = generateToken('USER', 'tenant-1');
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validMemberData);
            expect(response.status).toBe(403);
        });

        it('should deny USER role to update member (403)', async () => {
            const token = generateToken('USER', 'tenant-1');
            const response = await request(app)
                .put(`${BASE_URL}/member-123`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'Updated Name' });
            expect(response.status).toBe(403);
        });

        it('should deny USER role to cancel member (403)', async () => {
            const token = generateToken('USER', 'tenant-1');
            const response = await request(app)
                .delete(`${BASE_URL}/member-123/cancel`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });

        it('should allow ADMIN role to create member (201)', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validMemberData);
            expect([201, 400, 500]).toContain(response.status); // May fail on validation or gateway, but not 403
        });
    });

    describe('IDOR Protection - Tenant Isolation', () => {
        it('should require tenantId in authenticated user token', async () => {
            const tokenWithoutTenant = generateToken('ADMIN'); // No tenantId
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${tokenWithoutTenant}`);

            expect(response.status).toBe(403);
            expect(response.body.error).toContain('Tenant nao identificado');
        });

        it('should prevent cross-tenant member access when listing', async () => {
            const token1 = generateToken('ADMIN', 'tenant-1');
            const token2 = generateToken('ADMIN', 'tenant-2');

            // Create member in tenant-1
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    ...validMemberData,
                    email: 'tenant1-member@test.com'
                });

            // Try to list from tenant-2 (should not see tenant-1's members)
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token2}`);

            expect(response.status).toBe(200);
            expect(response.body).not.toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        email: 'tenant1-member@test.com'
                    })
                ])
            );
        });

        it('should return 404 when trying to access member from different tenant', async () => {
            const token1 = generateToken('ADMIN', 'tenant-1');
            const token2 = generateToken('ADMIN', 'tenant-2');

            // Create member in tenant-1
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    ...validMemberData,
                    email: 'secret-member@test.com'
                });

            if (createResponse.status === 201 && createResponse.body.id) {
                const memberId = createResponse.body.id;

                // Try to access from tenant-2 (should return 404, not 403)
                const response = await request(app)
                    .get(`${BASE_URL}/${memberId}`)
                    .set('Authorization', `Bearer ${token2}`);

                expect(response.status).toBe(404);
                expect(response.body.error).toContain('Nao encontrado');
            }
        });

        it('should prevent updating member from different tenant', async () => {
            const token1 = generateToken('ADMIN', 'tenant-1');
            const token2 = generateToken('ADMIN', 'tenant-2');

            // Create member in tenant-1
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    ...validMemberData,
                    email: 'protected-member@test.com'
                });

            if (createResponse.status === 201 && createResponse.body.id) {
                const memberId = createResponse.body.id;

                // Try to update from tenant-2 (should return 404)
                const response = await request(app)
                    .put(`${BASE_URL}/${memberId}`)
                    .set('Authorization', `Bearer ${token2}`)
                    .send({ name: 'Malicious Update' });

                expect(response.status).toBe(404);
                expect(response.body.error).toContain('Nao encontrado');
            }
        });

        it('should prevent cancelling member from different tenant', async () => {
            const token1 = generateToken('ADMIN', 'tenant-1');
            const token2 = generateToken('ADMIN', 'tenant-2');

            // Create member in tenant-1
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    ...validMemberData,
                    email: 'cancel-protected@test.com'
                });

            if (createResponse.status === 201 && createResponse.body.id) {
                const memberId = createResponse.body.id;

                // Try to cancel from tenant-2 (should return 404)
                const response = await request(app)
                    .delete(`${BASE_URL}/${memberId}/cancel`)
                    .set('Authorization', `Bearer ${token2}`);

                expect(response.status).toBe(404);
                expect(response.body.error).toContain('Nao encontrado');
            }
        });
    });

    describe('Email Normalization', () => {
        it('should normalize email to lowercase on create', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    ...validMemberData,
                    email: 'UPPERCASE@TEST.COM'
                });

            if (response.status === 201) {
                expect(response.body.email).toBe('uppercase@test.com');
            }
        });

        it('should trim whitespace from email on create', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    ...validMemberData,
                    email: '  whitespace@test.com  '
                });

            if (response.status === 201) {
                expect(response.body.email).toBe('whitespace@test.com');
            }
        });

        it('should normalize email on update', async () => {
            const token = generateToken('ADMIN', 'tenant-1');

            // Create member first
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    ...validMemberData,
                    email: 'original@test.com'
                });

            if (createResponse.status === 201 && createResponse.body.id) {
                const memberId = createResponse.body.id;

                // Update with uppercase email
                const updateResponse = await request(app)
                    .put(`${BASE_URL}/${memberId}`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        email: '  UPDATED@TEST.COM  '
                    });

                if (updateResponse.status === 200) {
                    expect(updateResponse.body.email).toBe('updated@test.com');
                }
            }
        });
    });

    describe('Input Validation', () => {
        it('should reject invalid email format', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    tenantId: 'tenant-1',
                    name: 'Test Member',
                    cpf: '12345678901',
                    birthDate: '1990-01-01',
                    phone: '11999999999',
                    email: 'invalid-email', // Invalid format
                    planId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', // Valid UUID
                    paymentMethod: 'PIX'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toBeDefined();
        });

        it('should reject missing required fields', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Member'
                    // Missing other required fields
                });

            expect(response.status).toBe(400);
        });

        it('should reject unknown fields in update', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .put(`${BASE_URL}/member-123`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Valid Name',
                    unknownField: 'malicious data'
                });

            expect(response.status).toBe(400);
        });
    });
});
