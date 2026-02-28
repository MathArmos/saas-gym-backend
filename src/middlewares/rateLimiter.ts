import rateLimit from 'express-rate-limit';

/**
 * Base rate limiter configuration
 */
const createRateLimiter = (max: number, message: string) => rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max,
    message: {
        error: message,
        retryAfter: '15 minutes'
    },
    standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
    legacyHeaders: false, // Disable `X-RateLimit-*` headers

    handler: (req: any, res: any) => {
        console.warn(`[SECURITY] Rate limit exceeded from IP: ${req.ip} - Limit: ${max}`);

        res.status(429).json({
            error: message,
            retryAfter: Math.ceil((req.rateLimit?.resetTime?.getTime() ?? Date.now()) / 1000)
        });
    },

    // Skip rate limiting in test and development environments
    skip: () => process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'development'
});

/**
 * Login rate limiter - CRITICAL SECURITY
 * Prevents brute force attacks on authentication
 * Industry standard: 5-10 attempts per 15 minutes
 * References: Auth0, AWS Cognito, Okta
 */
export const loginRateLimiter = createRateLimiter(
    5,
    'Muitas tentativas de login. Tente novamente em alguns minutos.'
);

/**
 * Creation rate limiter - HIGH SECURITY
 * For sensitive creation operations (tenants, admins, plans)
 * Industry standard: 5-10 creates per 15 minutes
 * References: Stripe, Heroku, AWS Organizations
 */
export const creationRateLimiter = createRateLimiter(
    5,
    'Muitas tentativas de criação. Tente novamente em alguns minutos.'
);

/**
 * Mutation rate limiter - MODERATE SECURITY
 * For update/delete operations
 * Industry standard: 20 mutations per 15 minutes
 * References: Stripe, Chargebee, Recurly
 */
export const mutationRateLimiter = createRateLimiter(
    20,
    'Muitas requisições de alteração. Tente novamente em alguns minutos.'
);

/**
 * Read rate limiter - STANDARD
 * For GET operations
 * Industry standard: 100 reads per 15 minutes
 * References: Most REST APIs
 */
export const readRateLimiter = createRateLimiter(
    100,
    'Muitas requisições de leitura. Tente novamente em alguns minutos.'
);

/**
 * Dashboard rate limiter - STANDARD
 * For dashboard endpoints (multiple queries)
 * Industry standard: 60-100 requests per 15 minutes
 * References: Datadog, New Relic, Google Analytics
 */
export const dashboardRateLimiter = createRateLimiter(
    100,
    'Muitas requisições ao dashboard. Tente novamente em alguns minutos.'
);

/**
 * @deprecated Use specific rate limiters instead
 * Global rate limiter - kept for backward compatibility
 */
export const rateLimiter = readRateLimiter;
