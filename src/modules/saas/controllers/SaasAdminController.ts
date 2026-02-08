import { Response } from "express";
import { AuthenticatedRequest } from '../../../middlewares';

import { UpdateSaasAdminSchema, CreateSaasAdminSchema } from "./schemas/SaasAdminSchema";

import { getSaasAdminService } from "../factories/SaasAdminServiceFactory";
import { ErrorHandler } from "../../../shared/errors";
class SaasAdminController {
    
    async createSaasAdmin(req: AuthenticatedRequest, res: Response) {
        try {
            const validatedData = await CreateSaasAdminSchema.validate(req.body);

            const result = await getSaasAdminService().createSaasAdmin(validatedData);

            return res.status(201).json(result);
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

    async getAllSaasAdmin(req: AuthenticatedRequest, res: Response) {
        try {
            const result = await getSaasAdminService().getAllSaasAdmin();

            return res.status(200).json(result);

        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async getSaasAdminById(req: AuthenticatedRequest, res: Response) {
        try {
            const {id} = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await getSaasAdminService().getSaasAdminById(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async updateSaasAdmin(req: AuthenticatedRequest, res: Response) {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({ error: 'ID é obrigatório' });
        }

        // IDOR Protection: Prevent role escalation if somehow bypassed
        if (req.body.role && req.user?.role !== 'SUPER_ADMIN') {
            console.warn(`[SECURITY] Privilege escalation attempt by user ${req.user?.id}`);
            return res.status(403).json({
                error: 'Apenas SUPER_ADMIN pode alterar roles'
            });
        }

        // validação Yup
        const validatedData = await UpdateSaasAdminSchema.validate(req.body, { strict: true });

        const result = await getSaasAdminService().updateSaasAdmin(id, validatedData);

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

    async archiveSaasAdmin(req: AuthenticatedRequest, res: Response) {

        try {
            const { id } = req.params;

            if(!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            // IDOR Protection: Prevent self-archival
            if (req.user?.id === id) {
                console.warn(`[SECURITY] Self-archival attempt by user ${req.user.id}`);
                return res.status(403).json({
                    error: 'Você não pode arquivar sua própria conta'
                });
            }

            const result = await getSaasAdminService().archiveSaasAdmin(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

}


export default SaasAdminController;