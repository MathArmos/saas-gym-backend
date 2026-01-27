import { Request, Response } from 'express';
import { CreateModalitySchema, UpdateModalitySchema } from './schemas/ModalitySchema';
import { modalityService } from '../factories/ModalityServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class ModalityController {

    async createModality(req: Request, res: Response) {
        try {
            await CreateModalitySchema.validate(req.body);

            const result = await modalityService.createModality(req.body);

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

    async getAllModalities(req: Request, res: Response) {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const result = await modalityService.getAllModalities(tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async getModalityById(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const result = await modalityService.getModalityById(id, tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async updateModality(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            await UpdateModalitySchema.validate(req.body, { strict: true });

            const result = await modalityService.updateModality(id, tenantId, req.body);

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

    async archiveModality(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const result = await modalityService.archiveModality(id, tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default ModalityController;
