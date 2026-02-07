import { Request, Response } from 'express';
import { DashboardSummaryQuerySchema, DashboardChartsQuerySchema } from './schemas/DashboardSchema';
import { getDashboardService } from '../factories/DashboardServiceFactory';
import { ErrorHandler } from '../../../shared/errors';
import { DashboardFilters } from '../models/Dashboard';

class DashboardController {

    async getSummary(req: Request, res: Response) {
        try {
            const validatedQuery = await DashboardSummaryQuerySchema.validate(req.query);

            const { tenantId, year, month } = validatedQuery;

            const result = await getDashboardService().getSummary(tenantId, year, month);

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

    async getCharts(req: Request, res: Response) {
        try {
            const validatedQuery = await DashboardChartsQuerySchema.validate(req.query);

            const filters: DashboardFilters = { tenantId: validatedQuery.tenantId };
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
