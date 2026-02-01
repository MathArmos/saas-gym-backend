import { Request, Response } from "express";

import { UpdateSaasAdminSchema, CreateSaasAdminSchema } from "./schemas/SaasAdminSchema";

import { getSaasAdminService } from "../factories/SaasAdminServiceFactory";
import { ErrorHandler } from "../../../shared/errors";
class SaasAdminController {
    
    async createSaasAdmin(req: Request, res: Response) {
        try {
            await CreateSaasAdminSchema.validate(req.body);

            const result = await getSaasAdminService().createSaasAdmin(req.body);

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

    async getAllSaasAdmin(req: Request, res: Response) {
        try {
            const result = await getSaasAdminService().getAllSaasAdmin();

            return res.status(200).json(result);

        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async getSaasAdminById(req: Request, res: Response) {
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

    async updateSaasAdmin(req: Request, res: Response) {
    try {
        const { id } = req.params;

        if (!id) {
            return res.status(400).json({ error: 'ID é obrigatório' });
        }

        // validação Yup
        await UpdateSaasAdminSchema.validate(req.body, { strict: true });

        const result = await getSaasAdminService().updateSaasAdmin(id, req.body);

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

    async archiveSaasAdmin(req: Request, res: Response) {

        try {
            const { id } = req.params;

            if(!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await getSaasAdminService().archiveSaasAdmin(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

}


export default SaasAdminController;