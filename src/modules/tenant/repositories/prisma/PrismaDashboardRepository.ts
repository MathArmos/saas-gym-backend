import prisma from '../../../../database/prisma';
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
import { PaymentStatus, PaymentMethod, MemberStatus } from '../../models/enums';

class PrismaDashboardRepository implements IDashboardRepository {

    async getSummary(tenantId: string, year: number, month: number): Promise<DashboardSummary> {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59, 999);

        // Total revenue (CONFIRMED + MANUAL payments in the month)
        const confirmedPayments = await prisma.payment.aggregate({
            where: {
                tenantId,
                status: { in: [PaymentStatus.CONFIRMED, PaymentStatus.MANUAL] },
                paymentDate: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _sum: { amountCents: true }
        });

        // Expected revenue (PENDING payments due in the month)
        const pendingPayments = await prisma.payment.aggregate({
            where: {
                tenantId,
                status: PaymentStatus.PENDING,
                dueDate: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _sum: { amountCents: true }
        });

        // Active subscriptions
        const activeSubscriptions = await prisma.member.count({
            where: {
                tenantId,
                status: MemberStatus.ACTIVE
            }
        });

        // Delinquency rate
        const totalPaymentsInMonth = await prisma.payment.count({
            where: {
                tenantId,
                dueDate: {
                    gte: startDate,
                    lte: endDate
                }
            }
        });

        const overduePaymentsInMonth = await prisma.payment.count({
            where: {
                tenantId,
                status: PaymentStatus.OVERDUE,
                dueDate: {
                    gte: startDate,
                    lte: endDate
                }
            }
        });

        const delinquencyRate = totalPaymentsInMonth > 0
            ? Math.round((overduePaymentsInMonth / totalPaymentsInMonth) * 100 * 100) / 100
            : 0;

        return {
            totalRevenueCents: confirmedPayments._sum.amountCents || 0,
            expectedRevenueCents: pendingPayments._sum.amountCents || 0,
            activeSubscriptions,
            delinquencyRate,
            period: { month, year }
        };
    }

    async getRevenueMonthly(tenantId: string, startDate: string, endDate: string): Promise<RevenueMonthlyData[]> {
        const { start, end } = this.parseDateRange(startDate, endDate);

        const payments = await prisma.payment.findMany({
            where: {
                tenantId,
                status: { in: [PaymentStatus.CONFIRMED, PaymentStatus.MANUAL] },
                paymentDate: {
                    gte: start,
                    lte: end
                }
            },
            select: {
                paymentDate: true,
                amountCents: true
            }
        });

        // Initialize all months with 0
        const revenueByMonth = new Map<string, number>();
        let current = new Date(start);
        while (current <= end) {
            const period = this.formatPeriod(current);
            revenueByMonth.set(period, 0);
            current.setMonth(current.getMonth() + 1);
        }

        // Aggregate payments
        payments.forEach(p => {
            if (p.paymentDate) {
                const period = this.formatPeriod(p.paymentDate);
                const currentValue = revenueByMonth.get(period) || 0;
                revenueByMonth.set(period, currentValue + p.amountCents);
            }
        });

        return Array.from(revenueByMonth.entries())
            .map(([period, revenueCents]) => ({ period, revenueCents }))
            .sort((a, b) => a.period.localeCompare(b.period));
    }

    async getPaymentStatusDistribution(tenantId: string, year: number, month: number): Promise<PaymentStatusData[]> {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0, 23, 59, 59, 999);

        const statusCounts = await prisma.payment.groupBy({
            by: ['status'],
            where: {
                tenantId,
                dueDate: {
                    gte: startDate,
                    lte: endDate
                }
            },
            _count: { id: true },
            _sum: { amountCents: true }
        });

        const total = statusCounts.reduce((sum, s) => sum + s._count.id, 0);

        return statusCounts.map(s => ({
            status: s.status as PaymentStatus,
            count: s._count.id,
            percentage: total > 0 ? Math.round((s._count.id / total) * 100 * 100) / 100 : 0,
            amountCents: s._sum.amountCents || 0
        }));
    }

    async getDelinquencyRate(tenantId: string, startDate: string, endDate: string): Promise<DelinquencyRateData[]> {
        const { start, end } = this.parseDateRange(startDate, endDate);

        const payments = await prisma.payment.findMany({
            where: {
                tenantId,
                dueDate: {
                    gte: start,
                    lte: end
                }
            },
            select: {
                dueDate: true,
                status: true
            }
        });

        // Initialize all months
        const dataByMonth = new Map<string, { overdueCount: number; totalCount: number }>();
        let current = new Date(start);
        while (current <= end) {
            const period = this.formatPeriod(current);
            dataByMonth.set(period, { overdueCount: 0, totalCount: 0 });
            current.setMonth(current.getMonth() + 1);
        }

        // Aggregate
        payments.forEach(p => {
            const period = this.formatPeriod(p.dueDate);
            const data = dataByMonth.get(period);
            if (data) {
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
        const membersByPlan = await prisma.member.groupBy({
            by: ['planId'],
            where: {
                tenantId,
                status: MemberStatus.ACTIVE
            },
            _count: { id: true }
        });

        const total = membersByPlan.reduce((sum, m) => sum + m._count.id, 0);

        // Get plan names
        const planIds = membersByPlan.map(m => m.planId);
        const plans = await prisma.plan.findMany({
            where: {
                id: { in: planIds },
                tenantId  // [TM-002] Defense-in-depth: ensure plans belong to correct tenant
            },
            select: { id: true, name: true }
        });

        const planMap = new Map(plans.map(p => [p.id, p.name]));

        return membersByPlan
            .map(m => ({
                planId: m.planId,
                planName: planMap.get(m.planId) || 'Unknown Plan',
                count: m._count.id,
                percentage: total > 0 ? Math.round((m._count.id / total) * 100 * 100) / 100 : 0
            }))
            .sort((a, b) => b.count - a.count);
    }

    async getGrowth(tenantId: string, startDate: string, endDate: string): Promise<GrowthData[]> {
        const { start, end } = this.parseDateRange(startDate, endDate);

        const members = await prisma.member.findMany({
            where: { tenantId },
            select: {
                enrollmentDate: true,
                status: true,
                updatedAt: true
            }
        });

        // Initialize all months
        const dataByMonth = new Map<string, { newMembers: number; churnedMembers: number }>();
        let current = new Date(start);
        while (current <= end) {
            const period = this.formatPeriod(current);
            dataByMonth.set(period, { newMembers: 0, churnedMembers: 0 });
            current.setMonth(current.getMonth() + 1);
        }

        // Count new members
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

        // Count churned members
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

        // Calculate cumulative total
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
        const membersByMethod = await prisma.member.groupBy({
            by: ['paymentMethod'],
            where: {
                tenantId,
                status: MemberStatus.ACTIVE
            },
            _count: { id: true }
        });

        const total = membersByMethod.reduce((sum, m) => sum + m._count.id, 0);

        // Get revenue by payment method
        const memberIds = await prisma.member.findMany({
            where: {
                tenantId,
                status: MemberStatus.ACTIVE
            },
            select: { id: true, paymentMethod: true }
        });

        const memberMethodMap = new Map(memberIds.map(m => [m.id, m.paymentMethod]));

        const confirmedPayments = await prisma.payment.findMany({
            where: {
                tenantId,
                status: { in: [PaymentStatus.CONFIRMED, PaymentStatus.MANUAL] }
            },
            select: {
                memberId: true,
                amountCents: true
            }
        });

        const revenueByMethod = new Map<PaymentMethod, number>();
        confirmedPayments.forEach(p => {
            const method = memberMethodMap.get(p.memberId);
            if (method) {
                const currentRevenue = revenueByMethod.get(method as PaymentMethod) || 0;
                revenueByMethod.set(method as PaymentMethod, currentRevenue + p.amountCents);
            }
        });

        return membersByMethod
            .map(m => ({
                method: m.paymentMethod as PaymentMethod,
                count: m._count.id,
                percentage: total > 0 ? Math.round((m._count.id / total) * 100 * 100) / 100 : 0,
                revenueCents: revenueByMethod.get(m.paymentMethod as PaymentMethod) || 0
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

        const [endYear, endMonth] = endDate.split('-').map(Number);

        // Get goals for revenue vs goal chart
        const goals = await prisma.tenantGoal.findMany({
            where: { tenantId }
        });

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
        const end = new Date(endYear!, endMonth!, 0, 23, 59, 59, 999);

        return { start, end };
    }
}

export default PrismaDashboardRepository;
