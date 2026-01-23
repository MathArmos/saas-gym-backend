import { Request, Response } from "express";
import { CreateSaasPlanData, UpdateSaasPlanData } from "./schemas/SaasPlanSchema";
import { saasPlanService } from "../factories/SaasPlanServiceFactory";
import { ErrorHandler } from "../../../shared/errors";

class SaasPlanController {

    createSaasPlan = async (req: Request, res: Response) => {
        try {
            await CreateSaasPlanData.validate(req.body);

            const result = await saasPlanService.createSaasPlan(req.body);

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

    getAllSaasPlans = async (req: Request, res: Response) => {
        try {
            const result = await saasPlanService.getAllSaasPlans();

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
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
            return ErrorHandler.handle(err, res);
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
            if (err.name === 'ValidationError') {
                return res.status(400).json({
                    error: err.message,
                    errors: err.errors
                });
            }
            return ErrorHandler.handle(err, res);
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
            return ErrorHandler.handle(err, res);
        }
    }
}

export default SaasPlanController;