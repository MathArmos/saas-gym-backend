import AppError from "./AppError";

/**
 * 409 - Conflict
 * Use when: Duplicate CNPJ/email/slug, subscription already exists, tenant already archived, etc.
 */
class ConflictError extends AppError {
    constructor(message: string = 'Conflito de dados') {
        super(message, 409);
    }
}

export default ConflictError;
