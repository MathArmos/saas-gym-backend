import { DashboardSummary, DashboardCharts, DashboardFilters } from '../models/Dashboard';
import { IDashboardRepository } from '../repositories/IDashboardRepository';
import { ValidationError } from '../../../shared/errors';

class DashboardService {
    constructor(
        private readonly _dashboardRepository: IDashboardRepository
    ) {}

    async getSummary(tenantId: string, year?: number, month?: number): Promise<DashboardSummary> {
        const now = new Date();
        const targetYear = year ?? now.getFullYear();
        const targetMonth = month ?? (now.getMonth() + 1);

        // Validate month
        if (targetMonth < 1 || targetMonth > 12) {
            throw new ValidationError('Mes deve estar entre 1 e 12');
        }

        // Validate year
        const currentYear = now.getFullYear();
        if (targetYear < currentYear - 10 || targetYear > currentYear + 1) {
            throw new ValidationError('Ano invalido');
        }

        return this._dashboardRepository.getSummary(tenantId, targetYear, targetMonth);
    }

    async getCharts(filters: DashboardFilters): Promise<DashboardCharts> {
        // Validate dates if provided
        if (filters.startDate && !this.isValidPeriod(filters.startDate)) {
            throw new ValidationError('Formato de data inicial invalido. Use YYYY-MM');
        }

        if (filters.endDate && !this.isValidPeriod(filters.endDate)) {
            throw new ValidationError('Formato de data final invalido. Use YYYY-MM');
        }

        // Validate date range
        if (filters.startDate && filters.endDate) {
            if (filters.startDate > filters.endDate) {
                throw new ValidationError('Data inicial deve ser anterior a data final');
            }

            // Limit to 24 months max
            const monthsDiff = this.getMonthsDifference(filters.startDate, filters.endDate);
            if (monthsDiff > 24) {
                throw new ValidationError('Periodo maximo de consulta e 24 meses');
            }
        }

        return this._dashboardRepository.getCharts(filters);
    }

    private isValidPeriod(period: string): boolean {
        const regex = /^\d{4}-(0[1-9]|1[0-2])$/;
        return regex.test(period);
    }

    private getMonthsDifference(startDate: string, endDate: string): number {
        const [startYear, startMonth] = startDate.split('-').map(Number);
        const [endYear, endMonth] = endDate.split('-').map(Number);

        return (endYear! - startYear!) * 12 + (endMonth! - startMonth!);
    }
}

export default DashboardService;
