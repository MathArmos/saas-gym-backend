import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import routes from "./routes/index.js";

const app = express();

// ============================================================================
// SECURITY CONFIGURATION
// ============================================================================

// 1. Configure trust proxy (adjust per deployment)
// Option A: Single reverse proxy layer (nginx, AWS ALB)
app.set('trust proxy', 1);

// Option B: No proxy (direct internet exposure)
// app.set('trust proxy', false);

// 2. Disable fingerprinting
app.disable('x-powered-by');

// 3. Security headers via Helmet
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'"],
            frameSrc: ["'none'"],
            objectSrc: ["'none'"],
            upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
        }
    },
    frameguard: { action: 'deny' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
}));

// 4. CORS - Allowlist only trusted origins
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
    ...(process.env.NODE_ENV === 'development' ? ['http://localhost:3000', 'http://localhost:5173'] : [])
];

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, Postman, server-to-server)
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Origin not allowed by CORS policy'));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
    maxAge: 86400
}));

// 5. Body parsing with explicit limits
app.use(express.json({
    limit: '10kb',
    strict: true,
    type: 'application/json'
}));

app.use(express.urlencoded({
    limit: '10kb',
    extended: false,
    parameterLimit: 50
}));

// ============================================================================
// ROUTES
// ============================================================================

app.use(routes);

// ============================================================================
// ERROR HANDLERS
// ============================================================================

// Custom 404 handler (must be after routes)
app.use((req: Request, res: Response) => {
    res.status(404).json({
        error: 'Endpoint não encontrado',
        path: req.path
    });
});

// Custom error handler (must be last, 4 parameters required)
app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    // Log full error server-side
    console.error('[ERROR]', {
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        ip: req.ip,
        error: err.message,
        stack: err.stack,
        user: (req as any).user?.id
    });

    // Send safe error to client
    const isDev = process.env.NODE_ENV === 'development';

    res.status(err.statusCode || 500).json({
        error: err.message || 'Erro interno do servidor',
        ...(isDev && { stack: err.stack })
    });
});

export default app;
