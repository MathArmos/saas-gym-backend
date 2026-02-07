import { Request, Response } from 'express';
import { CreatePaymentSchema, UpdatePaymentSchema, MarkAsPaidSchema } from './schemas/PaymentSchema';
import { getPaymentService } from '../factories/PaymentServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class PaymentController {

    createPayment = async (req: Request, res: Response) => {
        try {
            await CreatePaymentSchema.validate(req.body);

            // Converter dueDate de string para Date
            const paymentData = {
                ...req.body,
                dueDate: new Date(req.body.dueDate)
            };

            const paymentService = getPaymentService();
            const result = await paymentService.createPayment(paymentData);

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

    getAllPayments = async (req: Request, res: Response) => {
        try {
            const { tenantId, status, memberId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const filters: any = {};
            if (status && typeof status === 'string') {
                filters.status = status;
            }
            if (memberId && typeof memberId === 'string') {
                filters.memberId = memberId;
            }

            const paymentService = getPaymentService();
            const result = await paymentService.getAllPayments(tenantId, Object.keys(filters).length > 0 ? filters : undefined);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getPaymentById = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const paymentService = getPaymentService();
            const result = await paymentService.getPaymentById(id, tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getPaymentsByMemberId = async (req: Request, res: Response) => {
        try {
            const { memberId } = req.params;
            const { tenantId } = req.query;

            if (!memberId) {
                return res.status(400).json({ error: 'Member ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const paymentService = getPaymentService();
            const result = await paymentService.getPaymentsByMemberId(memberId, tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    updatePayment = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            await UpdatePaymentSchema.validate(req.body, { strict: true });

            // Converter dueDate de string para Date se fornecido
            const updateData = {
                ...req.body,
                ...(req.body.dueDate && { dueDate: new Date(req.body.dueDate) })
            };

            const paymentService = getPaymentService();
            const result = await paymentService.updatePayment(id, tenantId, updateData);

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

    markAsPaid = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            await MarkAsPaidSchema.validate(req.body);

            const paymentService = getPaymentService();
            const result = await paymentService.markAsPaid(id, tenantId, req.body);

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

    cancelPayment = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const paymentService = getPaymentService();
            const result = await paymentService.cancelPayment(id, tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    resendNotification = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const paymentService = getPaymentService();
            const success = await paymentService.resendNotification(id, tenantId);

            if (success) {
                return res.status(200).json({ message: 'Notificacao reenviada com sucesso' });
            } else {
                return res.status(500).json({ error: 'Falha ao reenviar notificacao' });
            }
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default PaymentController;
