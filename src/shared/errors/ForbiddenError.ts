import AppError from "./AppError";

/**
 * 403 - Forbidden
 * Use when: User doesn't have permission
 */
class ForbiddenError extends AppError {
    constructor(message: string = 'Acesso negado') {
        super(message, 403);
    }
}

export default ForbiddenError;
