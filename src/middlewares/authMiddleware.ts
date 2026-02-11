import { Request, Response, NextFunction } from 'express';
import { authService } from '../modules/auth/factories/AuthServiceFactory';
import { UnauthorizedError, ErrorHandler } from '../shared/errors';

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new UnauthorizedError('Token nao fornecido');
        }

        const token = authHeader.substring(7);
        const decoded = authService.verifyToken(token);

        (req as any).user = {
            id: decoded.sub,
            email: decoded.email,
            role: decoded.role,
            userType: decoded.userType,
            tenantId: decoded.tenantId,
        };
        next();
    } catch (err: any) {
        return ErrorHandler.handle(err, res);
    }
};