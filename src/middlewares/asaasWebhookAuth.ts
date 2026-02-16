import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';

export const asaasWebhookAuth = (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers['asaas-access-token'] as string | undefined;
    const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN;

    if (!expectedToken) {
        console.error('[SECURITY] ASAAS_WEBHOOK_TOKEN not configured');
        return res.status(500).json({ error: 'Webhook authentication not configured' });
    }

    if (!token) {
        console.warn(`[SECURITY] Asaas webhook without token from IP: ${req.ip}`);
        return res.status(401).json({ error: 'Missing asaas-access-token header' });
    }

    // Use constant-time comparison to prevent timing attacks
    const tokenBuffer = Buffer.from(token);
    const expectedBuffer = Buffer.from(expectedToken);

    // Check length first (prevents timing leak)
    if (tokenBuffer.length !== expectedBuffer.length) {
        console.warn(`[SECURITY] Invalid Asaas token length from IP: ${req.ip}`);
        return res.status(401).json({ error: 'Invalid webhook token' });
    }

    try {
        // crypto.timingSafeEqual() takes constant time regardless of input
        if (!crypto.timingSafeEqual(tokenBuffer, expectedBuffer)) {
            console.warn(`[SECURITY] Invalid Asaas token from IP: ${req.ip}`);
            return res.status(401).json({ error: 'Invalid webhook token' });
        }
    } catch (error) {
        console.warn(`[SECURITY] Token comparison error from IP: ${req.ip}`);
        return res.status(401).json({ error: 'Invalid webhook token' });
    }

    next();
};
