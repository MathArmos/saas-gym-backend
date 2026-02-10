import { Response } from "express";
import { AuthenticatedRequest } from "../../../middlewares/roleMiddleware";

import { CreateTenantSchema, UpdateTenantSchema } from "./schemas/TenantSchema";
import { UpdateTenantInput } from "../models";

import { getTenantService } from "../factories/TenantServiceFactory";
import { ErrorHandler } from "../../../shared/errors";

class TenantController {

    createTenant = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userId = req.user?.id;

            // Validate and transform the data (lowercase email/slug, trim, etc.)
            const validatedData = await CreateTenantSchema.validate(req.body);

            const result = await getTenantService().createTenant(validatedData);

            // Security logging
            console.log(`[SECURITY] Tenant created: ${result.id} by user ${userId}`);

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

    getAllTenants = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const result = await getTenantService().getAllTenants();

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getTenantById = async (req: AuthenticatedRequest, res: Response) => {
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

    updateTenant = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userId = req.user?.id;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            // Validate and transform the data (lowercase email/slug, trim, etc.)
            const validatedData = await UpdateTenantSchema.validate(req.body);

            // Security logging
            console.log(`[SECURITY] Tenant ${id} being updated by user ${userId}`);
            if (validatedData.gatewayApiKey !== undefined) {
                console.warn(`[SECURITY] Sensitive field 'gatewayApiKey' modified for tenant ${id} by user ${userId}`);
            }
            if (validatedData.status !== undefined) {
                console.warn(`[SECURITY] Tenant status changed for ${id} by user ${userId} to ${validatedData.status}`);
            }

            const result = await getTenantService().updateTenant(id, validatedData as UpdateTenantInput);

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

    archiveTenant = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userId = req.user?.id;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            // Security logging
            console.warn(`[SECURITY] Tenant ${id} being archived by user ${userId}`);

            const result = await getTenantService().archiveTenant(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    
}

export default TenantController;    