export interface WebhookLog {
    id: string;
    tenantId: string;
    event: string;
    payload: any;
    processed: boolean;
    error?: string;
    createdAt: Date;
}
