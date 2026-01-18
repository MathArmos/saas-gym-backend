import { Request, Response } from "express";
import { CreateSaasPlanData, UpdateSaasPlanData } from "./schemas/SaasPlanSchema";
import { saasPlanService } from "../factories/SaasPlanServiceFactory";

class SaasPlanController {

    createSaasPlan = async (req: Request, res: Response) => {
        try {
            await CreateSaasPlanData.validate(req.body);

            const result = await saasPlanService.createSaasPlan(req.body);

            return res.status(201).json(result);
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }

    getAllSaasPlans = async (req: Request, res: Response) => {
        try {
            const result = await saasPlanService.getAllSaasPlans();

            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }

    getSaasPlanById = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await saasPlanService.getSaasPlanById(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(404).json({ error: err.message });
        }
    }

    updateSaasPlan = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            await UpdateSaasPlanData.validate(req.body, { strict: true });

            const result = await saasPlanService.updateSaasPlan(id, req.body);

            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }

    archiveSaasPlan = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await saasPlanService.archiveSaasPlan(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }
}

export default SaasPlanController;