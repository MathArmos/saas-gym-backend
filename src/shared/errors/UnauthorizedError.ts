import AppError from "./AppError";

/**
 * 401 - Unauthorized
 * Use when: Authentication fails
 */
class UnauthorizedError extends AppError {
    constructor(message: string = 'Não autorizado') {
        super(message, 401);
    }
}

export default UnauthorizedError;
