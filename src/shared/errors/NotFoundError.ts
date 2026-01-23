import AppError from "./AppError";

/**
 * 404 - Resource not found
 * Use when: Tenant, Plan, Subscription, etc. not found
 */
class NotFoundError extends AppError {
    constructor(message: string = 'Recurso não encontrado') {
        super(message, 404);
    }
}

export default NotFoundError;
