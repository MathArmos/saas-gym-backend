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

    if (token !== expectedToken) {
        console.warn(`[SECURITY] Invalid Asaas token from IP: ${req.ip}`);
        return res.status(401).json({ error: 'Invalid webhook token' });
    }

    next();
};
