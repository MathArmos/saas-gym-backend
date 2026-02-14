import rateLimit from 'express-rate-limit';

export const webhookRateLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minuto
    max: 50, // 50 requests por minuto por IP
    message: { error: 'Too many webhook requests', retryAfter: '1 minute' },
    standardHeaders: true,
    legacyHeaders: false,

    handler: (req: any, res: any) => {
        console.warn(`[SECURITY] Webhook rate limit exceeded from IP: ${req.ip}`);
        res.status(429).json({
            error: 'Too many webhook requests',
            retryAfter: Math.ceil((req.rateLimit?.resetTime?.getTime() ?? Date.now()) / 1000)
        });
    },

    skip: () => process.env.NODE_ENV === 'test'
});
