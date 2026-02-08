import rateLimit from 'express-rate-limit';

/**
 * Global rate limiter
 * Prevents DoS, brute force, and scraping attacks
 */
export const rateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Max 100 requests per IP per window
    message: {
        error: 'Muitas requisições. Tente novamente em alguns minutos.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
    legacyHeaders: false, // Disable `X-RateLimit-*` headers

    handler: (req: any, res: any) => {
        console.warn(`[SECURITY] Rate limit exceeded from IP: ${req.ip}`);

        res.status(429).json({
            error: 'Muitas requisições. Tente novamente em alguns minutos.',
            retryAfter: Math.ceil((req.rateLimit?.resetTime?.getTime() ?? Date.now()) / 1000)
        });
    },

    // Skip rate limiting in test environment
    skip: () => process.env.NODE_ENV === 'test'
});
