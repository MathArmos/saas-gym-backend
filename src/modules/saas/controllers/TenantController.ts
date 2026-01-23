import { Request, Response } from "express";

import { CreateTenantSchema, UpdateTenantSchema } from "./schemas/TenantSchema";

import { getTenantService } from "../factories/TenantServiceFactory";
import { ErrorHandler } from "../../../shared/errors";

class TenantController {

    createTenant = async (req: Request, res: Response) => {
        try {
            await CreateTenantSchema.validate(req.body);

            const result = await getTenantService().createTenant(req.body);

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

    getAllTenants = async (req: Request, res: Response) => {
        try {
            const result = await getTenantService().getAllTenants();

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getTenantById = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await getTenantService().getTenantById(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    updateTenant = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            await UpdateTenantSchema.validate(req.body, { strict: true });

            const result = await getTenantService().updateTenant(id, req.body);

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

    archiveTenant = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await getTenantService().archiveTenant(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    
}

export default TenantController;    