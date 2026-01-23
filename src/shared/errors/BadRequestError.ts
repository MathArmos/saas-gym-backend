import AppError from "./AppError";

/**
 * 400 - Bad Request
 * Use when: Generic bad requests, invalid business logic, etc.
 */
class BadRequestError extends AppError {
    constructor(message: string = 'Requisição inválida') {
        super(message, 400);
    }
}

export default BadRequestError;
