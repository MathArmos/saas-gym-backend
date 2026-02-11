import { Response } from 'express';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';
import { DashboardSummaryQuerySchema, DashboardChartsQuerySchema } from './schemas/DashboardSchema';
import { getDashboardService } from '../factories/DashboardServiceFactory';
import { ErrorHandler } from '../../../shared/errors';
import { DashboardFilters } from '../models/Dashboard';

class DashboardController {

    async getSummary(req: AuthenticatedRequest, res: Response) {
        try {
            const tenantId = req.user?.tenantId;

            if (!tenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const validatedQuery = await DashboardSummaryQuerySchema.validate(req.query);

            const result = await getDashboardService().getSummary(tenantId, validatedQuery.year, validatedQuery.month);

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

    async getCharts(req: AuthenticatedRequest, res: Response) {
        try {
            const tenantId = req.user?.tenantId;

            if (!tenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const validatedQuery = await DashboardChartsQuerySchema.validate(req.query);

            const filters: DashboardFilters = { tenantId };
            if (validatedQuery.startDate) filters.startDate = validatedQuery.startDate;
            if (validatedQuery.endDate) filters.endDate = validatedQuery.endDate;

            const result = await getDashboardService().getCharts(filters);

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
}

export default DashboardController;
