import rateLimit from 'express-rate-limit';

/**
 * Rate limiter for admin creation endpoints
 * Prevents mass account creation and enumeration attacks
 */
export const adminCreationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Max 5 creation attempts per IP per window
    message: {
        error: 'Muitas tentativas de criação. Tente novamente em 15 minutos.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
    legacyHeaders: false, // Disable `X-RateLimit-*` headers

    // Custom handler for rate limit exceeded
    handler: (req, res) => {
        console.warn(`[SECURITY] Rate limit exceeded for admin creation from IP: ${req.ip}`);
        res.status(429).json({
            error: 'Muitas tentativas de criação. Tente novamente em 15 minutos.',
            retryAfter: Math.ceil((req.rateLimit?.resetTime?.getTime() ?? Date.now()) / 1000)
        });
    },

    // Skip rate limiting in test environment
    skip: (req) => process.env.NODE_ENV === 'test'
});

/**
 * Rate limiter for read operations
 * Prevents data scraping and DoS
 */
export const adminReadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Max 100 read requests per IP per window
    message: {
        error: 'Muitas requisições. Tente novamente em alguns minutos.'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => process.env.NODE_ENV === 'test'
});

/**
 * Rate limiter for update/delete operations
 * Prevents abuse of mutation endpoints
 */
export const adminMutationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // Max 20 update/delete requests per IP per window
    message: {
        error: 'Muitas operações de modificação. Tente novamente em 15 minutos.'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => process.env.NODE_ENV === 'test'
});
