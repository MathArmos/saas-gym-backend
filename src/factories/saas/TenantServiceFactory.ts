import InMemoryTenantRepository from "../../repositories/in-memory/saas/InMemoryTenantRepository";
import TenantService from "../../services/saas/TenantService";

export const tenantRepository = new InMemoryTenantRepository();

export const tenantService = new TenantService(tenantRepository);


