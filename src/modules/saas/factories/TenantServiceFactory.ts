import InMemoryTenantRepository from "../repositories/in-memory/InMemoryTenantRepository";
import TenantService from "../services/TenantService";

export const tenantRepository = new InMemoryTenantRepository();

export const tenantService = new TenantService(tenantRepository);


