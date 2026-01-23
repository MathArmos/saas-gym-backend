import AppError from "./AppError";

/**
 * 400 - Validation Error
 * Use when: Business validation fails (not Yup schema validation)
 */
class ValidationError extends AppError {
    constructor(message: string = 'Erro de validação') {
        super(message, 400);
    }
}

export default ValidationError;
