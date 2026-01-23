// src/shared/integrations/errors/PaymentGatewayErrors.ts

/**
 * Base class for all payment gateway related errors.
 * Encapsulates common properties like a descriptive message and an optional original error.
 */
export class PaymentGatewayError extends Error {
    public readonly name: string = 'PaymentGatewayError';
    public readonly details?: any; // To hold specific error details from the gateway

    constructor(message: string, details?: any, originalError?: Error) {
        super(message);
        this.details = details;
        if (originalError?.stack) {
            this.stack = originalError.stack;
        }
        // Set the prototype explicitly to ensure proper inheritance
        Object.setPrototypeOf(this, PaymentGatewayError.prototype);
    }
}

/**
 * Represents a resource not found error within the payment gateway (HTTP 404).
 * E.g., customer or subscription ID not found.
 */
export class PaymentGatewayNotFoundError extends PaymentGatewayError {
    public readonly name: string = 'PaymentGatewayNotFoundError';
    constructor(message: string = 'Resource not found in payment gateway.', details?: any, originalError?: Error) {
        super(message, details, originalError);
        Object.setPrototypeOf(this, PaymentGatewayNotFoundError.prototype);
    }
}

/**
 * Represents a bad request error due to invalid input or business logic (HTTP 400).
 * E.g., invalid customer data, missing required fields.
 */
export class PaymentGatewayBadRequestError extends PaymentGatewayError {
    public readonly name: string = 'PaymentGatewayBadRequestError';
    constructor(message: string = 'Bad request to payment gateway. Invalid data provided.', details?: any, originalError?: Error) {
        super(message, details, originalError);
        Object.setPrototypeOf(this, PaymentGatewayBadRequestError.prototype);
    }
}

/**
 * Represents an authentication or authorization failure with the payment gateway (HTTP 401/403).
 * E.g., invalid API key, insufficient permissions.
 */
export class PaymentGatewayUnauthorizedError extends PaymentGatewayError {
    public readonly name: string = 'PaymentGatewayUnauthorizedError';
    constructor(message: string = 'Unauthorized access to payment gateway. Check credentials or permissions.', details?: any, originalError?: Error) {
        super(message, details, originalError);
        Object.setPrototypeOf(this, PaymentGatewayUnauthorizedError.prototype);
    }
}

/**
 * Represents a rate limit error when too many requests are sent to the payment gateway (HTTP 429).
 */
export class PaymentGatewayRateLimitError extends PaymentGatewayError {
    public readonly name: string = 'PaymentGatewayRateLimitError';
    constructor(message: string = 'Payment gateway rate limit exceeded. Please try again later.', details?: any, originalError?: Error) {
        super(message, details, originalError);
        Object.setPrototypeOf(this, PaymentGatewayRateLimitError.prototype);
    }
}

/**
 * Represents any other unexpected or unhandled error from the payment gateway.
 */
export class PaymentGatewayUnknownError extends PaymentGatewayError {
    public readonly name: string = 'PaymentGatewayUnknownError';
    constructor(message: string = 'An unknown error occurred with the payment gateway.', details?: any, originalError?: Error) {
        super(message, details, originalError);
        Object.setPrototypeOf(this, PaymentGatewayUnknownError.prototype);
    }
}
