import { Response } from 'express';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';
import { CreatePaymentSchema, UpdatePaymentSchema, MarkAsPaidSchema } from './schemas/PaymentSchema';
import { getPaymentService } from '../factories/PaymentServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class PaymentController {

    createPayment = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const idempotencyKey = req.headers['x-idempotency-key'] as string;

            if (!idempotencyKey) {
                return res.status(400).json({ error: 'X-Idempotency-Key header e obrigatorio' });
            }

            await CreatePaymentSchema.validate(req.body);

            const paymentData = {
                ...req.body,
                tenantId: userTenantId,
                dueDate: new Date(req.body.dueDate),
                idempotencyKey
            };

            const paymentService = getPaymentService();
            const result = await paymentService.createPayment(paymentData);

            console.warn(`[SECURITY] Payment created: ${result.id} by user ${req.user?.id} for tenant ${userTenantId}`);

            if (result.status === 'GATEWAY_PENDING') {
                return res.status(202).json({
                    message: 'Pagamento criado, aguardando gateway',
                    payment: result
                });
            }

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

    getAllPayments = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const { status, memberId } = req.query;

            const filters: any = {};
            if (status && typeof status === 'string') {
                filters.status = status;
            }
            if (memberId && typeof memberId === 'string') {
                filters.memberId = memberId;
            }

            const paymentService = getPaymentService();
            const result = await paymentService.getAllPayments(userTenantId, Object.keys(filters).length > 0 ? filters : undefined);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getPaymentById = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const paymentService = getPaymentService();
            const result = await paymentService.getPaymentById(id, userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getPaymentsByMemberId = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { memberId } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!memberId) {
                return res.status(400).json({ error: 'Member ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const paymentService = getPaymentService();
            const result = await paymentService.getPaymentsByMemberId(memberId, userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    updatePayment = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            await UpdatePaymentSchema.validate(req.body, { strict: true });

            const updateData = {
                ...req.body,
                ...(req.body.dueDate && { dueDate: new Date(req.body.dueDate) })
            };

            const paymentService = getPaymentService();
            const result = await paymentService.updatePayment(id, userTenantId, updateData);

            console.warn(`[SECURITY] Payment updated: ${id} by user ${req.user?.id} for tenant ${userTenantId}`);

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

    markAsPaid = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            await MarkAsPaidSchema.validate(req.body);

            const paymentService = getPaymentService();
            const result = await paymentService.markAsPaid(id, userTenantId, {
                markedAsPaidBy: req.user!.id
            });

            console.warn(`[SECURITY] Payment marked as paid: ${id} by user ${req.user?.id} for tenant ${userTenantId}`);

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

    cancelPayment = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const paymentService = getPaymentService();
            const result = await paymentService.cancelPayment(id, userTenantId);

            console.warn(`[SECURITY] Payment cancelled: ${id} by user ${req.user?.id} for tenant ${userTenantId}`);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    resendNotification = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const paymentService = getPaymentService();
            const success = await paymentService.resendNotification(id, userTenantId);

            if (success) {
                console.warn(`[SECURITY] Payment notification resent: ${id} by user ${req.user?.id} for tenant ${userTenantId}`);
                return res.status(200).json({ message: 'Notificacao reenviada com sucesso' });
            } else {
                return res.status(500).json({ error: 'Falha ao reenviar notificacao' });
            }
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    verifyPayment = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const paymentService = getPaymentService();
            const result = await paymentService.verifyPaymentStatus(id, userTenantId);

            console.warn(`[SECURITY] Payment verified: ${id} by user ${req.user?.id} for tenant ${userTenantId}`);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default PaymentController;
