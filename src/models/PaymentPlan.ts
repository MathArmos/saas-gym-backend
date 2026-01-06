export interface PaymentPlan {
    id: string;
    name: string;
    priceCents: number;
    paymentMethods: string[];
    features?: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}