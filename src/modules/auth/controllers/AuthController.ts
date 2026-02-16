import { Request, Response } from 'express';
import { LoginSchema } from './schemas/AuthSchema';
import { getAuthService } from '../factories/AuthServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class AuthController {

    async login(req: Request, res: Response) {
        try {
            await LoginSchema.validate(req.body);

            const { email, password, userType, tenantSlug } = req.body;
            const result = await getAuthService().login(email, password, userType, tenantSlug);

            return res.status(200).json(result);
        } catch (err: any) {
            if (err.name === 'ValidationError') {
                return res.status(400).json({
                    error: err.message,
                    errors: err.errors
                });
            }
            return ErrorHandler.handle(err, res);
        }
    }

    async me(req: Request, res: Response) {
        try {
            const user = (req as any).user;
            return res.status(200).json({ user });
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default AuthController;