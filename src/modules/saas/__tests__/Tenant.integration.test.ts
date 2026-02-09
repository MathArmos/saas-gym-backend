import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import {
    setCustomerGateway,
    resetTenantFactory,
    useInMemoryRepository
} from '../factories/TenantServiceFactory.js';
import {
    ICustomerGateway,
    CreateCustomerData,
    UpdateCustomerData,
    CustomerResponse
} from '../../../shared/integrations/interfaces/index.js';

// Mock implementation of ICustomerGateway for testing
class MockCustomerGateway implements ICustomerGateway {
    private customers: Map<string, CustomerResponse> = new Map();
    private idCounter = 1;

    async createCustomer(data: CreateCustomerData): Promise<CustomerResponse> {
        const id = `cus_mock_${this.idCounter++}`;
        const customer: CustomerResponse = {
            id,
            name: data.name,
            document: data.document,
            email: data.email ?? null,
            phone: data.phone ?? null,
            mobilePhone: data.mobilePhone ?? null,
            externalReference: data.externalReference ?? null
        };
        this.customers.set(id, customer);
        return customer;
    }

    async getCustomer(customerId: string): Promise<CustomerResponse | null> {
        const customer = this.customers.get(customerId);
        return customer ?? null;
    }

    async updateCustomer(customerId: string, data: UpdateCustomerData): Promise<CustomerResponse> {
        const customer = this.customers.get(customerId);
        if (!customer) {
            throw new Error('Customer not found');
        }
        const updated: CustomerResponse = {
            ...customer,
            name: data.name ?? customer.name,
            email: data.email ?? customer.email,
            phone: data.phone ?? customer.phone
        };
        this.customers.set(customerId, updated);
        return updated;
    }

    async deleteCustomer(customerId: string): Promise<{ deleted: boolean }> {
        const existed = this.customers.has(customerId);
        this.customers.delete(customerId);
        return { deleted: existed };
    }

    reset(): void {
        this.customers.clear();
        this.idCounter = 1;
    }
}

describe('Tenant Integration Tests', () => {
    const BASE_URL = '/api/saas/tenants';
    let createdTenantId: string;
    let mockGateway: MockCustomerGateway;
    let superAdminToken: string;

    // Helper function to generate JWT tokens
    const generateToken = (role: string) => {
        return jwt.sign(
            { id: 'test-user-id', email: 'test@test.com', role },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const validTenant = {
        cnpj: '12345678901234',
        name: 'Academia Teste',
        email: 'academia@teste.com',
        phone: '11999999999',
        slug: 'academia-teste'
    };

    beforeAll(() => {
        useInMemoryRepository();
        mockGateway = new MockCustomerGateway();
        setCustomerGateway(mockGateway);
        // Generate SUPER_ADMIN token for tests
        superAdminToken = generateToken('SUPER_ADMIN');
    });

    beforeEach(() => {
        mockGateway.reset();
    });

    afterAll(() => {
        resetTenantFactory();
    });

    describe('POST /api/saas/tenants', () => {
        it('should create a new tenant with valid data and generate gatewayCustomerId', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send(validTenant);

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.cnpj).toBe(validTenant.cnpj);
            expect(response.body.name).toBe(validTenant.name);
            expect(response.body.email).toBe(validTenant.email);
            expect(response.body.phone).toBe(validTenant.phone);
            expect(response.body.slug).toBe(validTenant.slug);
            expect(response.body.status).toBe('ACTIVE');

            // Verify gatewayCustomerId was automatically created
            expect(response.body).toHaveProperty('gatewayCustomerId');
            expect(response.body.gatewayCustomerId).toMatch(/^cus_mock_/);

            createdTenantId = response.body.id;
        });

        it('should return 409 when creating tenant with duplicate CNPJ', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    ...validTenant,
                    email: 'outro@email.com',
                    slug: 'outro-slug'
                });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('CNPJ');
        });

        it('should return 409 when creating tenant with duplicate email', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    ...validTenant,
                    cnpj: '98765432109876',
                    slug: 'outro-slug-2'
                });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Email');
        });

        it('should return 409 when creating tenant with duplicate slug', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    ...validTenant,
                    cnpj: '11111111111111',
                    email: 'novoemail@teste.com'
                });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Slug');
        });

        it('should return 400 when required fields are missing', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({ name: 'Apenas Nome' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when CNPJ has invalid length', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    ...validTenant,
                    cnpj: '123',
                    email: 'novoemail2@teste.com',
                    slug: 'novo-slug-2'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when email is invalid', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    ...validTenant,
                    cnpj: '22222222222222',
                    email: 'email-invalido',
                    slug: 'novo-slug-3'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('GET /api/saas/tenants', () => {
        it('should return list of active tenants', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeGreaterThan(0);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('cnpj');
            expect(response.body[0]).toHaveProperty('gatewayCustomerId');
        });
    });

    describe('GET /api/saas/tenants/:id', () => {
        it('should return tenant by ID', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdTenantId}`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdTenantId);
            expect(response.body.cnpj).toBe(validTenant.cnpj);
            expect(response.body.name).toBe(validTenant.name);
            expect(response.body).toHaveProperty('gatewayCustomerId');
        });

        it('should return 404 when tenant not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('PUT /api/saas/tenants/:id', () => {
        it('should update tenant with valid data', async () => {
            const updateData = {
                name: 'Academia Atualizada',
                phone: '11888888888'
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdTenantId}`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(updateData.name);
            expect(response.body.phone).toBe(updateData.phone);
            expect(response.body.cnpj).toBe(validTenant.cnpj);
            expect(response.body.email).toBe(validTenant.email);
        });

        it('should update tenant status', async () => {
            const updateData = {
                status: 'SUSPENDED'
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdTenantId}`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('SUSPENDED');
        });

        it('should return 400 when updating with invalid status', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdTenantId}`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({ status: 'INVALID_STATUS' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when updating with unknown fields', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdTenantId}`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({ unknownField: 'value' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('PATCH /api/saas/tenants/:id/archive', () => {
        // Reset tenant status to ACTIVE before archive tests
        beforeAll(async () => {
            await request(app)
                .put(`${BASE_URL}/${createdTenantId}`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({ status: 'ACTIVE' });
        });

        it('should archive the tenant', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdTenantId}/archive`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('SUSPENDED');
        });

        it('should return 409 when archiving already archived tenant', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdTenantId}/archive`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('GET /api/saas/tenants (after archive)', () => {
        it('should not return archived tenant in list', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(200);

            const archivedTenant = response.body.find(
                (tenant: { id: string }) => tenant.id === createdTenantId
            );
            expect(archivedTenant).toBeUndefined();
        });
    });
});
