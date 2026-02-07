export interface WellhubUser {
    id: string;
    tenantId: string;
    wellhubId: string;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export type CreateWellhubUser = Pick<WellhubUser, 'tenantId' | 'wellhubId' | 'firstName' | 'lastName'> & {
    email?: string;
    phone?: string;
};

export type UpdateWellhubUser = Partial<Pick<WellhubUser, 'firstName' | 'lastName' | 'email' | 'phone'>>;
