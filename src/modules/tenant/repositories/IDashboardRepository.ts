import {
    DashboardSummary,
    DashboardCharts,
    DashboardFilters,
    RevenueMonthlyData,
    PaymentStatusData,
    DelinquencyRateData,
    MembersByPlanData,
    GrowthData,
    PaymentMethodData
} from '../models/Dashboard';

export interface IDashboardRepository {
    // Summary (Cards)
    getSummary(tenantId: string, year: number, month: number): Promise<DashboardSummary>;

    // Individual chart data (for flexibility)
    getRevenueMonthly(tenantId: string, startDate: string, endDate: string): Promise<RevenueMonthlyData[]>;
    getPaymentStatusDistribution(tenantId: string, year: number, month: number): Promise<PaymentStatusData[]>;
    getDelinquencyRate(tenantId: string, startDate: string, endDate: string): Promise<DelinquencyRateData[]>;
    getMembersByPlan(tenantId: string): Promise<MembersByPlanData[]>;
    getGrowth(tenantId: string, startDate: string, endDate: string): Promise<GrowthData[]>;
    getPaymentMethodDistribution(tenantId: string): Promise<PaymentMethodData[]>;

    // Aggregated charts (all at once for efficiency)
    getCharts(filters: DashboardFilters): Promise<DashboardCharts>;
}
