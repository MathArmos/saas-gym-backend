import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../../../shared/errors';
import PasswordService from './PasswordService';
import { JWTPayload, LoginResponse, AuthenticatedUser, UserType } from '../types';
import PrismaSaasAdminRepository from '../../saas/repositories/prisma/PrismaSaasAdminRepository';
import PrismaAdminRepository from '../../tenant/repositories/prisma/PrismaAdminRepository';
import PrismaTenantRepository from '../../saas/repositories/prisma/PrismaTenantRepository';

class AuthService {
    private readonly jwtSecret: string;
    private readonly jwtExpiresIn: string;

    constructor(
        private readonly _saasAdminRepository: PrismaSaasAdminRepository,
        private readonly _tenantAdminRepository: PrismaAdminRepository,
        private readonly _tenantRepository: PrismaTenantRepository
    ) {
        const jwtSecret = process.env.JWT_SECRET;

        if (!jwtSecret) {
            throw new Error('FATAL: JWT_SECRET environment variable is required');
        }

        if (jwtSecret.length < 32) {
            throw new Error('FATAL: JWT_SECRET must be at least 32 characters');
        }

        this.jwtSecret = jwtSecret;
        this.jwtExpiresIn = process.env.JWT_EXPIRES_IN || '24h';
    }

    async login(email: string, password: string, userType: UserType, tenantSlug?: string): Promise<LoginResponse> {
        if (userType === 'saas_admin') {
            return this.loginSaasAdmin(email, password);
        }

        if (userType === 'admin') {
            if (!tenantSlug) {
                throw new UnauthorizedError('Slug do tenant e obrigatorio para login de admin');
            }
            return this.loginTenantAdmin(email, password, tenantSlug);
        }

        throw new UnauthorizedError('Tipo de usuario nao suportado');
    }

    private async loginTenantAdmin(email: string, password: string, tenantSlug: string): Promise<LoginResponse> {
        const tenant = await this._tenantRepository.findBySlug(tenantSlug);

        if (!tenant || !tenant.isActive) {
            throw new UnauthorizedError('Credenciais invalidas');
        }

        const admin = await this._tenantAdminRepository.findByEmail(email, tenant.id);

        if (!admin || !admin.isActive) {
            throw new UnauthorizedError('Credenciais invalidas');
        }

        const isPasswordValid = await PasswordService.compare(password, admin.password);
        if (!isPasswordValid) {
            throw new UnauthorizedError('Credenciais invalidas');
        }

        const payload: JWTPayload = {
            sub: admin.id,
            email: admin.email,
            role: admin.role,
            userType: 'admin',
            tenantId: tenant.id
        };

        const accessToken = jwt.sign(
            payload,
            this.jwtSecret,
            { expiresIn: this.jwtExpiresIn } as jwt.SignOptions
        );

        return {
            accessToken,
            user: {
                id: admin.id,
                email: admin.email,
                name: admin.name,
                role: admin.role,
                userType: 'admin',
                tenantId: tenant.id
            }
        };
    }

    private async loginSaasAdmin(email: string, password: string): Promise<LoginResponse> {
        const admin = await this._saasAdminRepository.findByEmail(email);

        if (!admin || !admin.isActive) {
            throw new UnauthorizedError('Credenciais invalidas');
        }

        const isPasswordValid = await PasswordService.compare(password, admin.password);
        if (!isPasswordValid) {
            throw new UnauthorizedError('Credenciais invalidas');
        }

        const payload: JWTPayload = {
            sub: admin.id,
            email: admin.email,
            role: admin.role,
            userType: 'saas_admin'
        };

        const accessToken = jwt.sign(
            payload,
            this.jwtSecret,
            { expiresIn: this.jwtExpiresIn } as jwt.SignOptions
        );

        return {
            accessToken,
            user: {
                id: admin.id,
                email: admin.email,
                name: admin.name,
                role: admin.role,
                userType: 'saas_admin'
            }
        };
    }

    verifyToken(token: string): AuthenticatedUser {
        try {
            return jwt.verify(token, this.jwtSecret) as AuthenticatedUser;
        } catch {
            throw new UnauthorizedError('Token invalido ou expirado');
        }
    }
}

export default AuthService;