import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

// Factory imports
import {
    setSaasAdminRepository,
    setTenantAdminRepository,
    setTenantRepository,
    resetAuthFactory,
    getAuthService
} from '../factories/AuthServiceFactory.js';

// Repository imports
import InMemorySaasAdminRepository from '../../saas/repositories/in-memory/InMemorySaasAdminRepository.js';
import InMemoryAdminRepository from '../../tenant/repositories/in-memory/InMemoryAdminRepository.js';
import InMemoryTenantRepository from '../../saas/repositories/in-memory/InMemoryTenantRepository.js';
import PasswordService from '../services/PasswordService.js';

describe('AuthService Integration Tests', () => {
    const BASE_URL = '/api/auth';

    // Shared repository instance
    let adminRepository: InMemorySaasAdminRepository;

    // Default admin from InMemorySaasAdminRepository constructor
    const defaultAdmin = {
        email: 'admin@test.com',
        password: 'TestPassword123!',
        userType: 'saas_admin'
    };

    beforeAll(() => {
        // Create and inject in-memory repositories
        adminRepository = new InMemorySaasAdminRepository();
        setSaasAdminRepository(adminRepository);
        setTenantAdminRepository(new InMemoryAdminRepository());
        setTenantRepository(new InMemoryTenantRepository());
        // Force AuthService to use the in-memory repositories
        getAuthService();
    });

    afterAll(() => {
        // Reset factory to avoid state leaking to other test suites
        resetAuthFactory();
    });

    describe('POST /api/auth/login', () => {
        it('should login with valid credentials and return JWT token', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send(defaultAdmin);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('accessToken');
            expect(response.body).toHaveProperty('user');
            expect(response.body.user).toHaveProperty('id');
            expect(response.body.user.email).toBe(defaultAdmin.email);
            expect(response.body.user.userType).toBe('saas_admin');
            expect(response.body.user.role).toBe('SUPER_ADMIN');
            expect(response.body.user).not.toHaveProperty('password');

            // Verify token is valid
            const decoded = jwt.verify(
                response.body.accessToken,
                process.env.JWT_SECRET || 'test-secret'
            ) as any;
            expect(decoded.email).toBe(defaultAdmin.email);
            expect(decoded.userType).toBe('saas_admin');
        });

        it('should return 401 with invalid email', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'nonexistent@test.com',
                    password: 'TestPassword123!',
                    userType: 'saas_admin'
                });

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('invalidas');
        });

        it('should return 401 with invalid password', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: defaultAdmin.email,
                    password: 'WrongPassword123!',
                    userType: 'saas_admin'
                });

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('invalidas');
        });

        it('should return 401 when admin is inactive', async () => {
            // Create inactive admin
            const inactiveAdminEmail = 'inactive@test.com';
            await adminRepository.create({
                email: inactiveAdminEmail,
                password: 'TestPassword123!',
                name: 'Inactive Admin',
                role: 'SUPPORT'
            });

            // Archive admin to make isActive = false
            const inactiveAdmin = await adminRepository.findByEmail(inactiveAdminEmail);
            if (inactiveAdmin) {
                await adminRepository.update(inactiveAdmin.id, { isActive: false });
            }

            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: inactiveAdminEmail,
                    password: 'TestPassword123!',
                    userType: 'saas_admin'
                });

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('invalidas');
        });

        it('should return 400 with missing required fields', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: defaultAdmin.email
                    // missing password and userType
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 with invalid email format', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'invalid-email',
                    password: 'TestPassword123!',
                    userType: 'saas_admin'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('invalido');
        });

        it('should return 400 for admin login without tenantSlug', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: defaultAdmin.email,
                    password: defaultAdmin.password,
                    userType: 'admin' // Requires tenantSlug
                });

            // Schema validation fails because tenantSlug is required for admin
            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('POST /api/auth/login - tenant admin', () => {
        let tenantAdminRepository: InMemoryAdminRepository;
        let tenantRepository: InMemoryTenantRepository;

        const tenantSlug = 'academia-teste';
        const tenantAdminCredentials = {
            email: 'admin@academia.com',
            password: 'AdminPassword123!',
            userType: 'admin',
            tenantSlug
        };

        beforeAll(async () => {
            tenantAdminRepository = new InMemoryAdminRepository();
            tenantRepository = new InMemoryTenantRepository();

            setTenantRepository(tenantRepository);
            setTenantAdminRepository(tenantAdminRepository);
            // Reset authService singleton to pick up new repos
            resetAuthFactory();
            setSaasAdminRepository(adminRepository);
            setTenantRepository(tenantRepository);
            setTenantAdminRepository(tenantAdminRepository);
            getAuthService();

            // Seed tenant
            const tenant = await tenantRepository.create({
                cnpj: '12345678000199',
                name: 'Academia Teste',
                email: 'contato@academia.com',
                phone: '44999999999',
                slug: tenantSlug
            });

            // Seed tenant admin with hashed password
            const hashedPassword = await PasswordService.hash(tenantAdminCredentials.password);
            await tenantAdminRepository.create({
                tenantId: tenant.id,
                email: tenantAdminCredentials.email,
                password: hashedPassword,
                name: 'Admin Academia',
                phone: '44999999999'
            });
        });

        it('should login tenant admin and return JWT with tenantId', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send(tenantAdminCredentials);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('accessToken');
            expect(response.body.user.userType).toBe('admin');
            expect(response.body.user).toHaveProperty('tenantId');
            expect(response.body.user).not.toHaveProperty('password');

            const decoded = jwt.verify(
                response.body.accessToken,
                process.env.JWT_SECRET || 'test-secret'
            ) as any;
            expect(decoded.userType).toBe('admin');
            expect(decoded.tenantId).toBeDefined();
        });

        it('should return 400 for admin login without tenantSlug', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: tenantAdminCredentials.email,
                    password: tenantAdminCredentials.password,
                    userType: 'admin'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 401 for invalid tenant slug', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    ...tenantAdminCredentials,
                    tenantSlug: 'slug-inexistente'
                });

            expect(response.status).toBe(401);
            expect(response.body.error).toContain('invalidas');
        });

        it('should return 401 for wrong password', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    ...tenantAdminCredentials,
                    password: 'SenhaErrada123!'
                });

            expect(response.status).toBe(401);
            expect(response.body.error).toContain('invalidas');
        });

        it('should return 401 for inactive tenant admin', async () => {
            // Create an inactive admin
            const inactiveAdmin = await tenantAdminRepository.create({
                tenantId: (await tenantRepository.findBySlug(tenantSlug))!.id,
                email: 'inativo@academia.com',
                password: await PasswordService.hash('SenhaValida123!'),
                name: 'Admin Inativo',
                phone: '44999999998'
            });
            await tenantAdminRepository.update(inactiveAdmin.id, inactiveAdmin.tenantId, { isActive: false });

            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'inativo@academia.com',
                    password: 'SenhaValida123!',
                    userType: 'admin',
                    tenantSlug
                });

            expect(response.status).toBe(401);
            expect(response.body.error).toContain('invalidas');
        });
    });

    describe('GET /api/auth/me', () => {
        let validToken: string;

        beforeAll(async () => {
            // Login to get valid token
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send(defaultAdmin);
            validToken = response.body.accessToken;
        });

        it('should return user info with valid token', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/me`)
                .set('Authorization', `Bearer ${validToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('user');
            expect(response.body.user.email).toBe(defaultAdmin.email);
            expect(response.body.user.userType).toBe('saas_admin');
        });

        it('should return 401 without token', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/me`);

            expect(response.status).toBe(401);
        });

        it('should return 401 with invalid token', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/me`)
                .set('Authorization', 'Bearer invalid-token');

            expect(response.status).toBe(401);
        });

        it('should return 401 with expired token', async () => {
            const expiredToken = jwt.sign(
                { id: 'test-id', email: 'test@test.com', role: 'SUPER_ADMIN', userType: 'saas_admin' },
                process.env.JWT_SECRET || 'test-secret',
                { expiresIn: '0s' } // Expired immediately
            );

            // Wait a bit to ensure token is expired
            await new Promise(resolve => setTimeout(resolve, 100));

            const response = await request(app)
                .get(`${BASE_URL}/me`)
                .set('Authorization', `Bearer ${expiredToken}`);

            expect(response.status).toBe(401);
        });
    });
});
