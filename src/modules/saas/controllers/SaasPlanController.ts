import { Request, Response } from "express";
import { CreateSaasPlanSchema } from "../schemas/SaasPlanSchema";

class SaasPlan {
    
    async createSaasPlan(req: Request, res: Response) {
        try {
            await CreateSaasPlanSchema.validate(req.body);

            // const result = await saasPlanService.createSaasPlan();


        } catch (err: any) {
            res.status(400).json({ error: err.message })
        }
    }
}

export default SaasPlan;