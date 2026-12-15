import { Response } from 'express';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';
import { CreateMemberSchema, UpdateMemberSchema } from './schemas/MemberSchema';
import { getMemberService } from '../factories/MemberServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class MemberController {

    createMember = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            // Capturar IP do cliente automaticamente para pagamento com cartão
            if (req.body.paymentMethod === 'CREDIT_CARD') {
                const forwardedFor = req.headers['x-forwarded-for'] as string | undefined;
                if (forwardedFor) {
                    req.body.remoteIp = forwardedFor.split(',')[0]?.trim();
                } else if (!req.body.remoteIp) {
                    // Fallback para req.ip quando não há proxy e o frontend não enviou o IP
                    req.body.remoteIp = req.ip;
                }
            }

            await CreateMemberSchema.validate(req.body);

            // IDOR Protection: Inject tenantId from JWT, ignore any tenantId from body
            const memberData = {
                ...req.body,
                tenantId: userTenantId
            };

            const memberService = getMemberService();
            const result = await memberService.createMember(memberData, undefined);

            console.log(`[SECURITY] Member created: ${result.id} by user ${req.user?.id} in tenant ${userTenantId}`);

            return res.status(201).json(result);
        } catch (err: any) {
            if (err.name === 'ValidationError') {
                console.error('[createMember] Validation error:', err.message, err.errors);
                return res.status(400).json({
                    error: err.message,
                    errors: err.errors
                });
            }
            return ErrorHandler.handle(err, res);
        }
    }

    getAllMembers = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const memberService = getMemberService();
            const result = await memberService.getAllMembers(userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getMemberById = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const memberService = getMemberService();
            const result = await memberService.getMemberById(id, userTenantId);

            // IDOR Protection: Service already validates tenantId, but return 404 if not found
            if (!result) {
                console.warn(`[SECURITY] IDOR attempt: User ${req.user?.id} tried to access member ${id} from different tenant`);
                return res.status(404).json({ error: 'Nao encontrado' });
            }

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    updateMember = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            await UpdateMemberSchema.validate(req.body, { strict: true });

            const memberService = getMemberService();
            const result = await memberService.updateMember(id, userTenantId, req.body);

            // IDOR Protection: If service returns null/undefined, member doesn't exist or belongs to different tenant
            if (!result) {
                console.warn(`[SECURITY] IDOR attempt: User ${req.user?.id} tried to update member ${id} from different tenant`);
                return res.status(404).json({ error: 'Nao encontrado' });
            }

            console.log(`[SECURITY] Member updated: ${id} by user ${req.user?.id} in tenant ${userTenantId}`);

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

    cancelMember = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const memberService = getMemberService();
            const result = await memberService.cancelMember(id, userTenantId);

            // IDOR Protection: If service returns null/undefined, member doesn't exist or belongs to different tenant
            if (!result) {
                console.warn(`[SECURITY] IDOR attempt: User ${req.user?.id} tried to cancel member ${id} from different tenant`);
                return res.status(404).json({ error: 'Nao encontrado' });
            }

            console.log(`[SECURITY] Member cancelled: ${id} by user ${req.user?.id} in tenant ${userTenantId}`);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getPendingSync = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const memberService = getMemberService();
            const result = await memberService.getPendingGatewaySync(userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    syncGateway = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const memberService = getMemberService();
            const result = await memberService.syncGateway(id, userTenantId);

            if (result.alreadySynced) {
                const { alreadySynced, ...member } = result;
                return res.status(200).json({
                    ...member,
                    message: 'Membro ja esta sincronizado com o gateway'
                });
            }

            console.log(`[SECURITY] Member gateway sync: ${id} by user ${req.user?.id} in tenant ${userTenantId}`);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default MemberController;
