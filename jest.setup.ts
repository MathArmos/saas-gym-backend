// Jest setup file - runs before all tests
// Sets required environment variables for testing

process.env.JWT_SECRET = 'test-jwt-secret-with-at-least-32-characters-for-testing';
process.env.JWT_EXPIRES_IN = '24h';
process.env.ASAAS_WEBHOOK_TOKEN = 'test-webhook-token';
process.env.ASAAS_API_KEY = 'test-api-key';
process.env.ASAAS_API_URL = 'https://api-sandbox.asaas.com/v3';
process.env.NODE_ENV = 'test';
