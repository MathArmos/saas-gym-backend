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
} from '../../models/Dashboard';
import { IDashboardRepository } from '../IDashboardRepository';
import { IPaymentRepository } from '../IPaymentRepository';
import { Payment } from '../../models/Payment';
import { Member } from '../../models/Member';
import { Plan } from '../../models/Plan';
import { TenantGoal } from '../../models/TenantGoal';
import { PaymentStatus, PaymentMethod, MemberStatus } from '../../models/enums';

// Interfaces for repository dependencies
interface IMemberRepository {
    findAll(tenantId: string): Promise<Member[]>;
}

interface IPlanRepository {
    findAll(tenantId: string): Promise<Plan[]>;
}

interface ITenantGoalRepository {
    findByYearMonth(tenantId: string, year: number, month: number): Promise<TenantGoal | null>;
    findAll(tenantId: string): Promise<TenantGoal[]>;
}

class InMemoryDashboardRepository implements IDashboardRepository {
    constructor(
        private paymentRepository: IPaymentRepository,
        private memberRepository: IMemberRepository,
        private planRepository: IPlanRepository,
        private tenantGoalRepository: ITenantGoalRepository
    ) {}

    async getSummary(tenantId: string, year: number, month: number): Promise<DashboardSummary> {
        const payments = await this.paymentRepository.findAll(tenantId);
        const members = await this.memberRepository.findAll(tenantId);

        // Filter payments for the specified month/year
        const monthPayments = payments.filter(p => {
            const paymentDate = p.paymentDate ? new Date(p.paymentDate) : null;
            const dueDate = new Date(p.dueDate);

            // For confirmed payments, use paymentDate
            if (p.status === PaymentStatus.CONFIRMED || p.status === PaymentStatus.MANUAL) {
                return paymentDate &&
                    paymentDate.getFullYear() === year &&
                    paymentDate.getMonth() + 1 === month;
            }

            // For pending/overdue, use dueDate
            return dueDate.getFullYear() === year && dueDate.getMonth() + 1 === month;
        });

        // Total revenue (confirmed + manual)
        const totalRevenueCents = monthPayments
            .filter(p => p.status === PaymentStatus.CONFIRMED || p.status === PaymentStatus.MANUAL)
            .reduce((sum, p) => sum + p.amountCents, 0);

        // Expected revenue (pending)
        const expectedRevenueCents = monthPayments
            .filter(p => p.status === PaymentStatus.PENDING)
            .reduce((sum, p) => sum + p.amountCents, 0);

        // Active subscriptions (members with ACTIVE status)
        const activeSubscriptions = members.filter(m => m.status === MemberStatus.ACTIVE).length;

        // Delinquency rate
        const overdueCount = monthPayments.filter(p => p.status === PaymentStatus.OVERDUE).length;
        const totalPaymentsCount = monthPayments.length;
        const delinquencyRate = totalPaymentsCount > 0
            ? (overdueCount / totalPaymentsCount) * 100
            : 0;

        return {
            totalRevenueCents,
            expectedRevenueCents,
            activeSubscriptions,
            delinquencyRate: Math.round(delinquencyRate * 100) / 100,
            period: { month, year }
        };
    }

    async getRevenueMonthly(tenantId: string, startDate: string, endDate: string): Promise<RevenueMonthlyData[]> {
        const payments = await this.paymentRepository.findAll(tenantId);
        const { start, end } = this.parseDateRange(startDate, endDate);

        const revenueByMonth = new Map<string, number>();

        // Initialize all months in range with 0
        let current = new Date(start);
        while (current <= end) {
            const period = this.formatPeriod(current);
            revenueByMonth.set(period, 0);
            current.setMonth(current.getMonth() + 1);
        }

        // Aggregate confirmed payments
        payments
            .filter(p => p.status === PaymentStatus.CONFIRMED || p.status === PaymentStatus.MANUAL)
            .filter(p => p.paymentDate)
            .forEach(p => {
                const date = new Date(p.paymentDate!);
                if (date >= start && date <= end) {
                    const period = this.formatPeriod(date);
                    const current = revenueByMonth.get(period) || 0;
                    revenueByMonth.set(period, current + p.amountCents);
                }
            });

        return Array.from(revenueByMonth.entries())
            .map(([period, revenueCents]) => ({ period, revenueCents }))
            .sort((a, b) => a.period.localeCompare(b.period));
    }

    async getPaymentStatusDistribution(tenantId: string, year: number, month: number): Promise<PaymentStatusData[]> {
        const payments = await this.paymentRepository.findAll(tenantId);

        // Filter payments for the month
        const monthPayments = payments.filter(p => {
            const dueDate = new Date(p.dueDate);
            return dueDate.getFullYear() === year && dueDate.getMonth() + 1 === month;
        });

        const statusCounts = new Map<PaymentStatus, { count: number; amountCents: number }>();

        // Initialize all statuses
        Object.values(PaymentStatus).forEach(status => {
            statusCounts.set(status, { count: 0, amountCents: 0 });
        });

        // Aggregate
        monthPayments.forEach(p => {
            const current = statusCounts.get(p.status)!;
            statusCounts.set(p.status, {
                count: current.count + 1,
                amountCents: current.amountCents + p.amountCents
            });
        });

        const total = monthPayments.length;

        return Array.from(statusCounts.entries())
            .filter(([_, data]) => data.count > 0)
            .map(([status, data]) => ({
                status,
                count: data.count,
                percentage: total > 0 ? Math.round((data.count / total) * 100 * 100) / 100 : 0,
                amountCents: data.amountCents
            }));
    }

    async getDelinquencyRate(tenantId: string, startDate: string, endDate: string): Promise<DelinquencyRateData[]> {
        const payments = await this.paymentRepository.findAll(tenantId);
        const { start, end } = this.parseDateRange(startDate, endDate);

        const dataByMonth = new Map<string, { overdueCount: number; totalCount: number }>();

        // Initialize all months
        let current = new Date(start);
        while (current <= end) {
            const period = this.formatPeriod(current);
            dataByMonth.set(period, { overdueCount: 0, totalCount: 0 });
            current.setMonth(current.getMonth() + 1);
        }

        // Aggregate
        payments.forEach(p => {
            const dueDate = new Date(p.dueDate);
            if (dueDate >= start && dueDate <= end) {
                const period = this.formatPeriod(dueDate);
                const data = dataByMonth.get(period)!;
                data.totalCount++;
                if (p.status === PaymentStatus.OVERDUE) {
                    data.overdueCount++;
                }
            }
        });

        return Array.from(dataByMonth.entries())
            .map(([period, data]) => ({
                period,
                rate: data.totalCount > 0
                    ? Math.round((data.overdueCount / data.totalCount) * 100 * 100) / 100
                    : 0,
                overdueCount: data.overdueCount,
                totalCount: data.totalCount
            }))
            .sort((a, b) => a.period.localeCompare(b.period));
    }

    async getMembersByPlan(tenantId: string): Promise<MembersByPlanData[]> {
        const members = await this.memberRepository.findAll(tenantId);
        const plans = await this.planRepository.findAll(tenantId);

        // Only active members
        const activeMembers = members.filter(m => m.status === MemberStatus.ACTIVE);
        const total = activeMembers.length;

        const countByPlan = new Map<string, number>();
        activeMembers.forEach(m => {
            const count = countByPlan.get(m.planId) || 0;
            countByPlan.set(m.planId, count + 1);
        });

        const planMap = new Map(plans.map(p => [p.id, p.name]));

        return Array.from(countByPlan.entries())
            .map(([planId, count]) => ({
                planId,
                planName: planMap.get(planId) || 'Unknown Plan',
                count,
                percentage: total > 0 ? Math.round((count / total) * 100 * 100) / 100 : 0
            }))
            .sort((a, b) => b.count - a.count);
    }

    async getGrowth(tenantId: string, startDate: string, endDate: string): Promise<GrowthData[]> {
        const members = await this.memberRepository.findAll(tenantId);
        const { start, end } = this.parseDateRange(startDate, endDate);

        const dataByMonth = new Map<string, { newMembers: number; churnedMembers: number }>();

        // Initialize all months
        let current = new Date(start);
        while (current <= end) {
            const period = this.formatPeriod(current);
            dataByMonth.set(period, { newMembers: 0, churnedMembers: 0 });
            current.setMonth(current.getMonth() + 1);
        }

        // Count new members by enrollment date
        members.forEach(m => {
            const enrollmentDate = new Date(m.enrollmentDate);
            if (enrollmentDate >= start && enrollmentDate <= end) {
                const period = this.formatPeriod(enrollmentDate);
                const data = dataByMonth.get(period);
                if (data) {
                    data.newMembers++;
                }
            }
        });

        // Count churned members (cancelled)
        members
            .filter(m => m.status === MemberStatus.CANCELLED)
            .forEach(m => {
                const updatedAt = new Date(m.updatedAt);
                if (updatedAt >= start && updatedAt <= end) {
                    const period = this.formatPeriod(updatedAt);
                    const data = dataByMonth.get(period);
                    if (data) {
                        data.churnedMembers++;
                    }
                }
            });

        // Calculate cumulative total active
        let cumulativeActive = members.filter(m => {
            const enrollmentDate = new Date(m.enrollmentDate);
            return enrollmentDate < start && m.status === MemberStatus.ACTIVE;
        }).length;

        const result: GrowthData[] = [];
        const periods = Array.from(dataByMonth.keys()).sort();

        for (const period of periods) {
            const data = dataByMonth.get(period)!;
            cumulativeActive += data.newMembers - data.churnedMembers;
            result.push({
                period,
                newMembers: data.newMembers,
                totalActive: Math.max(0, cumulativeActive),
                churnedMembers: data.churnedMembers
            });
        }

        return result;
    }

    async getPaymentMethodDistribution(tenantId: string): Promise<PaymentMethodData[]> {
        const members = await this.memberRepository.findAll(tenantId);
        const payments = await this.paymentRepository.findAll(tenantId);

        // Only active members
        const activeMembers = members.filter(m => m.status === MemberStatus.ACTIVE);
        const total = activeMembers.length;

        const countByMethod = new Map<PaymentMethod, { count: number; revenueCents: number }>();

        // Initialize all methods
        Object.values(PaymentMethod).forEach(method => {
            countByMethod.set(method, { count: 0, revenueCents: 0 });
        });

        // Count members by payment method
        activeMembers.forEach(m => {
            const data = countByMethod.get(m.paymentMethod)!;
            data.count++;
        });

        // Sum revenue by payment method (from confirmed payments)
        const memberMethodMap = new Map(members.map(m => [m.id, m.paymentMethod]));
        payments
            .filter(p => p.status === PaymentStatus.CONFIRMED || p.status === PaymentStatus.MANUAL)
            .forEach(p => {
                const method = memberMethodMap.get(p.memberId);
                if (method) {
                    const data = countByMethod.get(method)!;
                    data.revenueCents += p.amountCents;
                }
            });

        return Array.from(countByMethod.entries())
            .filter(([_, data]) => data.count > 0)
            .map(([method, data]) => ({
                method,
                count: data.count,
                percentage: total > 0 ? Math.round((data.count / total) * 100 * 100) / 100 : 0,
                revenueCents: data.revenueCents
            }))
            .sort((a, b) => b.count - a.count);
    }

    async getCharts(filters: DashboardFilters): Promise<DashboardCharts> {
        const { tenantId } = filters;
        const now = new Date();

        // Default: last 6 months
        const endDate = filters.endDate || this.formatPeriod(now);
        const defaultStart = new Date(now);
        defaultStart.setMonth(defaultStart.getMonth() - 5);
        const startDate = filters.startDate || this.formatPeriod(defaultStart);

        const [startYear, startMonth] = startDate.split('-').map(Number);
        const [endYear, endMonth] = endDate.split('-').map(Number);

        // Get goals for revenue vs goal chart
        const goals = await this.tenantGoalRepository.findAll(tenantId);
        const revenueMonthly = await this.getRevenueMonthly(tenantId, startDate, endDate);

        const revenueVsGoal = revenueMonthly.map(r => {
            const [year, month] = r.period.split('-').map(Number);
            const goal = goals.find(g => g.year === year && g.month === month);
            const goalCents = goal?.revenueCents || 0;
            return {
                period: r.period,
                revenueCents: r.revenueCents,
                goalCents,
                achievedPercentage: goalCents > 0
                    ? Math.round((r.revenueCents / goalCents) * 100 * 100) / 100
                    : 0
            };
        });

        return {
            period: {
                start: startDate,
                end: endDate
            },
            revenueMonthly,
            paymentStatus: await this.getPaymentStatusDistribution(tenantId, endYear!, endMonth!),
            revenueVsGoal,
            delinquencyRate: await this.getDelinquencyRate(tenantId, startDate, endDate),
            membersByPlan: await this.getMembersByPlan(tenantId),
            growth: await this.getGrowth(tenantId, startDate, endDate),
            paymentMethods: await this.getPaymentMethodDistribution(tenantId)
        };
    }

    // Helper methods
    private formatPeriod(date: Date): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        return `${year}-${month}`;
    }

    private parseDateRange(startDate: string, endDate: string): { start: Date; end: Date } {
        const [startYear, startMonth] = startDate.split('-').map(Number);
        const [endYear, endMonth] = endDate.split('-').map(Number);

        const start = new Date(startYear!, startMonth! - 1, 1);
        const end = new Date(endYear!, endMonth!, 0); // Last day of end month

        return { start, end };
    }
}

export default InMemoryDashboardRepository;
