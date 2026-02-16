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
    // [TM-002] IDOR Prevention: Non-SUPER_ADMIN users cannot override tenantId
    const queryTenantId = req.query.tenantId as string | undefined;

    // If user already has tenantId (from JWT), use it and ignore query param
    if (req.user?.tenantId) {
        // Log if non-SUPER_ADMIN attempted override (security monitoring)
        if (queryTenantId && req.user.role !== 'SUPER_ADMIN' && queryTenantId !== req.user.tenantId) {
            console.warn(`[SECURITY][TM-002] User ${req.user.id} (${req.user.role}) attempted tenantId override: ${queryTenantId} (ignored, using JWT: ${req.user.tenantId})`);
        }
        return next();
    }

    // SUPER_ADMIN without JWT tenantId must provide it via query
    if (req.user?.role === 'SUPER_ADMIN') {
        if (!queryTenantId) {
            return res.status(400).json({ error: 'tenantId e obrigatorio na query para SUPER_ADMIN' });
        }

        req.user.tenantId = queryTenantId;
    }

    next();
};
