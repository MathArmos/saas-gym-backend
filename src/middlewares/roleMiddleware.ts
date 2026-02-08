import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, ErrorHandler } from '../shared/errors';

type AllowedRoles = string[];

export interface AuthenticatedRequest extends Request {
    user?: {
        id: string;
        email: string;
        role: string;
        tenantId?: string;
        userType?: string;
    };
}

export const requireRole = (...allowedRoles: AllowedRoles) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        try {
            const user = req.user;

            if (!user) {
                console.warn('[SECURITY] Role check failed: No user in request');
                throw new ForbiddenError('Usuario nao autenticado');
            }

            if (!allowedRoles.includes(user.role)) {
                console.warn(`[SECURITY] Access denied: User ${user.id} with role ${user.role} attempted unauthorized access`);
                throw new ForbiddenError('Permissao insuficiente');
            }

            next();
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    };
};

// Alias for spec compliance
export const roleMiddleware = (allowedRoles: string[]) => requireRole(...allowedRoles);

export const requireUserType = (...allowedTypes: string[]) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        try {
            const user = req.user;

            if (!user) {
                console.warn('[SECURITY] UserType check failed: No user in request');
                throw new ForbiddenError('Usuario nao autenticado');
            }

            if (!user.userType || !allowedTypes.includes(user.userType)) {
                console.warn(`[SECURITY] Access denied: User ${user.id} with type ${user.userType} attempted unauthorized access`);
                throw new ForbiddenError('Tipo de usuario nao permitido');
            }

            next();
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    };
};