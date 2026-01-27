import { Request, Response, NextFunction } from 'express';
import { ForbiddenError, ErrorHandler } from '../shared/errors';

type AllowedRoles = string[];

export const requireRole = (...allowedRoles: AllowedRoles) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = (req as any).user;

            if (!user) {
                throw new ForbiddenError('Usuario nao autenticado');
            }

            if (!allowedRoles.includes(user.role)) {
                throw new ForbiddenError('Permissao insuficiente');
            }

            next();
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    };
};

export const requireUserType = (...allowedTypes: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = (req as any).user;

            if (!user) {
                throw new ForbiddenError('Usuario nao autenticado');
            }

            if (!allowedTypes.includes(user.userType)) {
                throw new ForbiddenError('Tipo de usuario nao permitido');
            }

            next();
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    };
};