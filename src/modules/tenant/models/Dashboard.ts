import { PaymentStatus, PaymentMethod } from './enums';

// === SUMMARY (Cards) ===
export interface DashboardSummary {
    totalRevenueCents: number;      // Receita confirmada do mes
    expectedRevenueCents: number;   // Receita prevista (pendente)
    activeSubscriptions: number;    // Membros ativos
    delinquencyRate: number;        // Taxa de inadimplencia (0-100)
    period: {
        month: number;
        year: number;
    };
}

// === CHARTS ===
export interface RevenueMonthlyData {
    period: string;        // "2025-01", "2025-02"
    revenueCents: number;  // Total confirmado no mes
}

export interface PaymentStatusData {
    status: PaymentStatus;
    count: number;
    percentage: number;
    amountCents: number;
}

export interface RevenueVsGoalData {
    period: string;           // "2025-01"
    revenueCents: number;     // Receita real
    goalCents: number;        // Meta definida
    achievedPercentage: number; // (revenue/goal) * 100
}

export interface DelinquencyRateData {
    period: string;        // "2025-01"
    rate: number;          // Percentual (0-100)
    overdueCount: number;  // Quantidade de pagamentos atrasados
    totalCount: number;    // Total de pagamentos no periodo
}

export interface MembersByPlanData {
    planId: string;
    planName: string;
    count: number;
    percentage: number;
}

export interface GrowthData {
    period: string;           // "2025-01"
    newMembers: number;       // Novos no mes (enrollmentDate)
    totalActive: number;      // Acumulado de ativos
    churnedMembers: number;   // Cancelados no mes
}

export interface PaymentMethodData {
    method: PaymentMethod;  // PIX, CREDIT_CARD, BOLETO, DEBIT_ACCOUNT
    count: number;          // Quantidade de membros
    percentage: number;
    revenueCents: number;   // Receita por metodo
}

// === RESPONSE COMPLETA ===
export interface DashboardCharts {
    period: {
        start: string;  // YYYY-MM
        end: string;    // YYYY-MM
    };
    revenueMonthly: RevenueMonthlyData[];
    paymentStatus: PaymentStatusData[];
    revenueVsGoal: RevenueVsGoalData[];
    delinquencyRate: DelinquencyRateData[];
    membersByPlan: MembersByPlanData[];
    growth: GrowthData[];
    paymentMethods: PaymentMethodData[];
}

// === FILTROS ===
export interface DashboardFilters {
    tenantId: string;
    startDate?: string;  // YYYY-MM
    endDate?: string;    // YYYY-MM
}
