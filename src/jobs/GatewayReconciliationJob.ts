import cron from 'node-cron';
import { IGatewayConfigRepository } from '../modules/tenant/repositories/IGatewayConfigRepository.js';
import MemberService from '../modules/tenant/services/MemberService.js';

const TAG = '[GatewayReconciliationJob]';

export class GatewayReconciliationJob {

    constructor(
        private readonly gatewayConfigRepository: IGatewayConfigRepository,
        private readonly memberService: MemberService
    ) {}

    start(): void {
        cron.schedule('*/15 * * * *', async () => {
            await this.reconcile();
        });
        console.log(`${TAG} Started — runs every 15 minutes`);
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
                const pending = await this.memberService.getPendingGatewaySync(tenantId);

                if (pending.length === 0) continue;

                console.log(`${TAG} Tenant ${tenantId}: ${pending.length} member(s) pending sync`);

                for (const member of pending) {
                    try {
                        await this.memberService.syncGateway(member.id, tenantId);
                        console.log(`${TAG} Member ${member.id} synced successfully`);
                    } catch (error) {
                        console.error(`${TAG} Failed to sync member ${member.id} (tenant ${tenantId}):`, error);
                        // Continue with next member — failure is isolated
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
