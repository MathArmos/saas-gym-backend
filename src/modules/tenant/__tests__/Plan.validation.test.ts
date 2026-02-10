import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import { resetPlanFactory, useInMemoryRepository } from '../factories/PlanServiceFactory';
import { resetModalityFactory, useInMemoryRepository as useInMemoryModalityRepository } from '../factories/ModalityServiceFactory';

describe('Plan Validation Tests', () => {
    const BASE_URL = '/api/tenant/plans';
    const TENANT_ID = '11111111-1111-1111-8111-111111111111';
    const token = jwt.sign(
        { id: 'test-user-id', email: 'test@test.com', role: 'ADMIN', tenantId: TENANT_ID },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
    );

    beforeEach(() => {
        resetPlanFactory();
        useInMemoryRepository();
        resetModalityFactory();
        useInMemoryModalityRepository();
    });

    const createTestModality = async () => {
        const response = await request(app)
            .post('/api/tenant/modalities')
            .set('Authorization', `Bearer ${token}`)
            .send({
                name: `Test Modality ${Date.now()}`
            });
        return response.body.id;
    };

    describe('Required Fields Validation', () => {
        it('should reject plan without name (400)', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    // Missing name
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    modalityId
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Nome e obrigatorio');
        });

        it('should reject plan without priceCents (400)', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    // Missing priceCents
                    interval: 'MONTHLY',
                    modalityId
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Valor e obrigatorio');
        });

        it('should reject plan without interval (400)', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    priceCents: 10000,
                    // Missing interval
                    modalityId
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Intervalo e obrigatorio');
        });

        it('should reject plan without modalityId (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY'
                    // Missing modalityId
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Modalidade e obrigatoria');
        });
    });

    describe('Field Format Validation', () => {
        it('should reject plan with short name (400)', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'A', // Too short (less than 2 characters)
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    modalityId
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Nome deve ter no minimo 2 caracteres');
        });

        it('should reject plan with negative price (400)', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    priceCents: -1000, // Negative price
                    interval: 'MONTHLY',
                    modalityId
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Valor deve ser positivo');
        });

        it('should reject plan with non-integer price (400)', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    priceCents: 100.5, // Non-integer
                    interval: 'MONTHLY',
                    modalityId
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Valor deve ser inteiro');
        });

        it('should reject plan with invalid interval (400)', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'DAILY', // Invalid interval
                    modalityId
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Intervalo invalido');
        });

        it('should reject plan with invalid modalityId UUID (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    modalityId: 'invalid-uuid'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('ID da modalidade invalido');
        });

        it('should reject plan with negative trialDays (400)', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    trialDays: -5, // Negative trial days
                    modalityId
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Dias de teste nao pode ser negativo');
        });
    });

    describe('String Trimming', () => {
        it('should trim whitespace from name', async () => {
            const modalityId = await createTestModality();
            const uniqueName = `  Test Plan ${Date.now()}  `;
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: uniqueName, // Name with spaces
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    modalityId
                });
            expect(response.status).toBe(201);
            expect(response.body.name).toBe(uniqueName.trim());
        });

        it('should trim whitespace from description', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: `Test Plan ${Date.now()}`,
                    description: '  Test Description  ', // Description with spaces
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    modalityId
                });
            expect(response.status).toBe(201);
            expect(response.body.description).toBe('Test Description');
        });
    });

    describe('Unknown Fields Rejection (Update)', () => {
        it('should reject update with unknown fields (400)', async () => {
            // First create a plan
            const modalityId = await createTestModality();
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    modalityId
                });

            const planId = createResponse.body.id;

            // Try to update with unknown field
            const response = await request(app)
                .put(`${BASE_URL}/${planId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Updated Plan',
                    unknownField: 'should fail' // Unknown field
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Campos desconhecidos nao sao permitidos');
        });
    });

    describe('Successful Validation', () => {
        it('should accept valid plan data (201)', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Valid Plan',
                    description: 'Valid Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    trialDays: 7,
                    modalityId
                });
            expect(response.status).toBe(201);
            expect(response.body).toMatchObject({
                name: 'Valid Plan',
                description: 'Valid Description',
                priceCents: 10000,
                interval: 'MONTHLY',
                trialDays: 7
            });
        });

        it('should accept valid plan without optional fields (201)', async () => {
            const modalityId = await createTestModality();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Minimal Plan',
                    priceCents: 5000,
                    interval: 'QUARTERLY',
                    modalityId
                    // No description or trialDays
                });
            expect(response.status).toBe(201);
            expect(response.body).toMatchObject({
                name: 'Minimal Plan',
                priceCents: 5000,
                interval: 'QUARTERLY'
            });
        });

        it('should accept all valid interval types', async () => {
            const intervals = ['MONTHLY', 'QUARTERLY', 'SEMIANNUALLY', 'YEARLY'];

            for (const interval of intervals) {
                const modalityId = await createTestModality();
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        name: `Plan ${interval}`,
                        priceCents: 10000,
                        interval,
                        modalityId
                    });
                expect(response.status).toBe(201);
                expect(response.body.interval).toBe(interval);
            }
        });
    });
});
