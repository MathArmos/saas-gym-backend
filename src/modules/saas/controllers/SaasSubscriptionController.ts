import { Response } from "express";
import { AuthenticatedRequest } from "../../../middlewares/roleMiddleware";
import { CreateSaasSubscriptionSchema, UpdateSaasSubscriptionSchema } from "./schemas/SaasSubscriptionSchema";
import { getSaasSubscriptionService } from "../factories/SaasSubscriptionServiceFactory";

import { Subscription } from "../models";
import { ErrorHandler } from "../../../shared/errors";


class SaasSubscriptionController {

    createSubscription = async (req: AuthenticatedRequest, res: Response) => {
        try {
            await CreateSaasSubscriptionSchema.validate(req.body);

            const result = await getSaasSubscriptionService().createSubscription(req.body);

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

    getAllSubscriptions = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const result = await getSaasSubscriptionService().getAllSubscriptions();

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getSubscriptionById = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await getSaasSubscriptionService().getSubscriptionById(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    updateSubscription = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            await UpdateSaasSubscriptionSchema.validate(req.body, { strict: true });

            const result = await getSaasSubscriptionService().updateSubscription(id, req.body);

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

    cancelSubscription = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await getSaasSubscriptionService().cancelSubscription(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default SaasSubscriptionController;