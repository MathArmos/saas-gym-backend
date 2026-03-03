import cron from 'node-cron';
import { IGatewayConfigRepository } from '../modules/tenant/repositories/IGatewayConfigRepository.js';
import PaymentService from '../modules/tenant/services/PaymentService.js';

const TAG = '[PaymentReconciliationJob]';

export class PaymentReconciliationJob {

    constructor(
        private readonly gatewayConfigRepository: IGatewayConfigRepository,
        private readonly paymentService: PaymentService
    ) {}

    start(): void {
        cron.schedule('*/30 * * * *', async () => {
            await this.reconcile();
        });
        console.log(`${TAG} Started — runs every 30 minutes`);
    }

    private async reconcile(): Promise<void> {
        console.log(`${TAG} Starting reconciliation cycle`);

        let activeConfigs;
        try {
            activeConfigs = await this.gatewayConfigRepository.findAllActive();
        } catch (error) {
            console.error(`${TAG} Failed to fetch active gateway configs:`, error);
            return;
        }

        if (activeConfigs.length === 0) {
            console.log(`${TAG} No active gateway configs found — skipping`);
            return;
        }

        for (const config of activeConfigs) {
            const { tenantId } = config;
            try {
                const pending = await this.paymentService.getGatewayPendingPayments(tenantId);

                if (pending.length === 0) continue;

                console.log(`${TAG} Tenant ${tenantId}: ${pending.length} payment(s) pending gateway sync`);

                for (const payment of pending) {
                    try {
                        await this.paymentService.retryGatewayCreation(payment.id, tenantId);
                        console.log(`${TAG} Payment ${payment.id} processed`);
                    } catch (error) {
                        console.error(`${TAG} Failed to process payment ${payment.id} (tenant ${tenantId}):`, error);
                        // Continue with next payment — failure is isolated
                    }
                }
            } catch (error) {
                console.error(`${TAG} Error processing tenant ${tenantId}:`, error);
                // Continue with next tenant — failure is isolated
            }
        }

        console.log(`${TAG} Reconciliation cycle complete`);
    }
}
