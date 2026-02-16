import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";

// ============================================================================
// SECURITY VALIDATIONS
// ============================================================================

// Validate JWT_SECRET strength
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('[FATAL] JWT_SECRET must be at least 32 characters');
    process.exit(1);
}

if (process.env.JWT_SECRET.includes('your-jwt-secret') ||
    process.env.JWT_SECRET.includes('REPLACE_WITH')) {
    console.error('[FATAL] JWT_SECRET not configured (still using example value)');
    process.exit(1);
}

// Validate ASAAS_WEBHOOK_TOKEN is set
if (!process.env.ASAAS_WEBHOOK_TOKEN) {
    console.warn('[WARNING] ASAAS_WEBHOOK_TOKEN not configured - webhooks will fail');
}

// ============================================================================
// SERVER STARTUP
// ============================================================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
