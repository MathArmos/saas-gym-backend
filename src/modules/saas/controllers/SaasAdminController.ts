import { Request, Response } from "express";

import { UpdateSaasAdminSchema, CreateSaasAdminSchema } from "./schemas/SaasAdminSchema";

import { saasAdminService } from "../factories/SaasAdminServiceFactory";
class SaasAdminController {
    
    async createSaasAdmin(req: Request, res: Response) {
        try {
            await CreateSaasAdminSchema.validate(req.body);

            const result = await saasAdminService.createSaasAdmin(req.body);

            return res.status(201).json(result);
        } catch (err: any) {    
            res.status(400).json({ error: err.message });
        }
    }

    async getAllSaasAdmin(req: Request, res: Response) {
        try {
            const result = await saasAdminService.getAllSaasAdmin();
            
            return res.status(200).json(result);

        } catch (err: any) {
            res.status(400).json({ error: err.message });   
        }
    }

    async getSaasAdminById(req: Request, res: Response) {
        try {
            const {id} = req.params;
            
            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await saasAdminService.getSaasAdminById(id);
            
            return res.status(200).json(result);
        } catch (err: any) {
            res.status(404).json({ error: err.message });   
        }
    }

    async updateSaasAdmin(req: Request, res: Response) {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            await UpdateSaasAdminSchema.validate(req.body, { strict: true });

            const result = await saasAdminService.updateSaasAdmin(id, req.body);

            return res.status(200).json(result);
        } catch (err: any) {
            res.status(400).json({ error: err.message });
        }
    }   

    async archiveSaasAdmin(req: Request, res: Response) {
    
        try {
            const { id } = req.params;

            if(!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await saasAdminService.archiveSaasAdmin(id);
            
            return res.status(200).json(result);
        } catch (err: any) {
            res.status(400).json({ error: err.message });
        }
    }

}


export default SaasAdminController;