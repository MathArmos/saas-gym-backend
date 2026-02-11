import { Request, Response } from 'express';
import { CreateMemberSchema, UpdateMemberSchema } from './schemas/MemberSchema';
import { getMemberService } from '../factories/MemberServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class MemberController {

    createMember = async (req: Request, res: Response) => {
        try {
            // Capturar IP do cliente automaticamente para pagamento com cartão
            if (req.body.paymentMethod === 'CREDIT_CARD') {
                req.body.remoteIp = req.headers['x-forwarded-for'] as string || req.ip;
            }

            await CreateMemberSchema.validate(req.body);

            // tenantGatewayApiKey pode vir do header ou de outro lugar
            const tenantGatewayApiKey = req.headers['x-gateway-api-key'] as string | undefined;

            const memberService = getMemberService();
            const result = await memberService.createMember(req.body, tenantGatewayApiKey);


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

    getAllMembers = async (req: Request, res: Response) => {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const memberService = getMemberService();
            const result = await memberService.getAllMembers(tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getMemberById = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const memberService = getMemberService();
            const result = await memberService.getMemberById(id, tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    updateMember = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            await UpdateMemberSchema.validate(req.body, { strict: true });

            const memberService = getMemberService();
            const result = await memberService.updateMember(id, tenantId, req.body);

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

    cancelMember = async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const memberService = getMemberService();
            const result = await memberService.cancelMember(id, tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default MemberController;
