import { Request, Response } from "express";
import { CreateSaasSubscriptionSchema, UpdateSaasSubscriptionSchema } from "./schemas/SaasSubscriptionSchema";
import { getSaasSubscriptionService } from "../factories/SaasSubscriptionServiceFactory";

class SaasSubscriptionController {

    createSubscription = async (req: Request, res: Response) => {
        try {

            await CreateSaasSubscriptionSchema.validate(req.body);

            const result = await getSaasSubscriptionService().createSubscription(req.body);

            return res.status(201).json(result);
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }

    getAllSubscriptions = async (req: Request, res: Response) => {
        try {

            const result = await getSaasSubscriptionService().getAllSubscriptions();

            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }

    getSubscriptionById = async (req: Request, res: Response) => {
        try {

            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await getSaasSubscriptionService().getSubscriptionById(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(404).json({ error: err.message });
        }
    }

    updateSubscription = async (req: Request, res: Response) => {
        try {

            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            await UpdateSaasSubscriptionSchema.validate(req.body, { strict: true });

            const result = await getSaasSubscriptionService().updateSubscription(id, req.body);

            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }

    cancelSubscription = async (req: Request, res: Response) => {
        try {

            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await getSaasSubscriptionService().cancelSubscription(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return res.status(400).json({ error: err.message });
        }
    }
}

export default SaasSubscriptionController;