import { Response } from 'express';
import AppError from './AppError';

/**
 * Centralized error handler for controllers
 */
class ErrorHandler {
    /**
     * Handle errors in controller catch blocks
     * @param error - The caught error
     * @param res - Express response object
     * @returns JSON response with appropriate status code
     */
    static handle(error: Error | AppError, res: Response) {
        // Handle operational errors (expected errors)
        if (error instanceof AppError) {
            return res.status(error.statusCode).json({
                error: error.message
            });
        }

        // Handle unexpected errors
        // In production, don't expose stack traces (security best practice)
        if (process.env.NODE_ENV === 'production') {
            console.error('Unexpected error:', error.message);
        } else {
            console.error('Unexpected error:', error);
        }

        return res.status(500).json({
            error: 'Erro interno do servidor'
        });
    }
}

export default ErrorHandler;
