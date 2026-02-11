import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './roleMiddleware';

/**
 * Middleware that resolves tenantId for SUPER_ADMIN users.
 *
 * - ADMIN: tenantId comes from JWT (already set)
 * - SUPER_ADMIN: tenantId comes from query param ?tenantId=xxx
 *
 * Must be placed AFTER authMiddleware and roleMiddleware.
 */
export const resolveTenantId = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (req.user?.tenantId) {
        return next();
    }

    if (req.user?.role === 'SUPER_ADMIN') {
        const tenantId = req.query.tenantId as string | undefined;

        if (!tenantId) {
            return res.status(400).json({ error: 'tenantId e obrigatorio na query para SUPER_ADMIN' });
        }

        req.user.tenantId = tenantId;
    }

    next();
};
