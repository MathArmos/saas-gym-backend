import { Prisma } from '@prisma/client';
import prisma from '../../../../database/prisma';
import { SaasPlan, CreateSaasPlanData, SaasInterval } from '../../models';

class PrismaSaasPlanRepository {

    async create(data: CreateSaasPlanData): Promise<SaasPlan> {
        const saasPlan = await prisma.saasPlan.create({
            data: {
                name: data.name,
                interval: data.interval as any,
                priceCents: data.priceCents,
                paymentMethods: data.paymentMethods as any[],
                features: data.features ?? null,
                gatewayProductId: data.gatewayProductId ?? null
            }
        });

        return {
            ...saasPlan,
            interval: saasPlan.interval as SaasInterval,
            paymentMethods: saasPlan.paymentMethods as string[]
        };
    }

    async findAll(): Promise<SaasPlan[]> {
        const saasPlans = await prisma.saasPlan.findMany();

        return saasPlans.map(plan => ({
            ...plan,
            interval: plan.interval as SaasInterval,
            paymentMethods: plan.paymentMethods as string[]
        }));
    }

    async findById(id: string): Promise<SaasPlan | null> {
        const saasPlan = await prisma.saasPlan.findUnique({
            where: { id }
        });

        if (!saasPlan) return null;

        return {
            ...saasPlan,
            interval: saasPlan.interval as SaasInterval,
            paymentMethods: saasPlan.paymentMethods as string[]
        };
    }

    async findByNameAndInterval(name: string, interval: SaasInterval): Promise<SaasPlan | null> {
        const saasPlan = await prisma.saasPlan.findUnique({
            where: {
                name_interval: {
                    name,
                    interval: interval as any
                }
            }
        });

        if (!saasPlan) return null;

        return {
            ...saasPlan,
            interval: saasPlan.interval as SaasInterval,
            paymentMethods: saasPlan.paymentMethods as string[]
        };
    }

    async update(id: string, data: Prisma.SaasPlanUpdateInput): Promise<SaasPlan> {
        const saasPlan = await prisma.saasPlan.update({
            where: { id },
            data
        });

        return {
            ...saasPlan,
            interval: saasPlan.interval as SaasInterval,
            paymentMethods: saasPlan.paymentMethods as string[]
        };
    }
}

export default PrismaSaasPlanRepository;
