export interface TenantGoal {
    id: string;
    tenantId: string;
    year: number;
    month: number; // 1-12
    revenueCents: number;
    membersCount: number | null;
    createdAt: Date;
    updatedAt: Date;
}

// Using TypeScript utility types instead of separate interfaces
export type CreateTenantGoal = Pick<TenantGoal, 'tenantId' | 'year' | 'month' | 'revenueCents'> & {
    membersCount?: number;
};

export type UpdateTenantGoal = Partial<Pick<TenantGoal, 'revenueCents' | 'membersCount'>>;
