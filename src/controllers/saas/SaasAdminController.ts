import { Request, Response } from "express";

import { CreateSaasAdminSchema } from "../schemas/saas/SaasAdminSchema";

import { saasAdminService } from "../../factories/saas/SaasAdminServiceFactory";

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
}

export default SaasAdminController;