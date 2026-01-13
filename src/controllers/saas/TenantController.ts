import { Request, Response } from "express";

import { CreateTenantSchema, UpdateTenantSchema } from "../schemas/saas/TenantSchema";

import { tenantService } from "../../factories/saas/TenantServiceFactory";

class TenantController {
    
    createTenant = async (req: Request, res: Response) => {
        try {
            await CreateTenantSchema.validate(req.body);

            const result = await tenantService.createTenant(req.body);
            
            return res.status(201).json(result);      
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }

    getAllTenants = async (req: Request, res: Response) => {
        try {
            const result = await tenantService.getAllTenants();

            return res.status(200).json(result);
            
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }

    getTenantById = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            
            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }
                        
            const result = await tenantService.getTenantById(id);
            
            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(404).json({ error: err.message });
        }
    }

    updateTenant = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            
            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }
            
            await UpdateTenantSchema.validate(req.body);
            
            const result = await tenantService.updateTenant(id, req.body);
            
            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }

    archiveTenant = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            
            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }
            
            const result = await tenantService.archiveTenant(id);
            
            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }

    
}

export default TenantController;    