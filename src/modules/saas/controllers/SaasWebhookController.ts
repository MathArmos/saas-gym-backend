import { Request, Response } from "express";
import { getSaasWebhookService } from "../factories/SaasWebhookServiceFactory";

class SaasWebhookController {

    handleWebhook = async (req: Request, res: Response) => {
        try {
            const payload = req.body;

            const result = await getSaasWebhookService().processWebhook(payload);

            return res.status(200).json(result);
        } catch (err: any) {
            console.error('Erro ao processar webhook:', err.message);
            return res.status(500).json({ error: 'Erro interno ao processar webhook' });
        }
    }
}

export default SaasWebhookController;