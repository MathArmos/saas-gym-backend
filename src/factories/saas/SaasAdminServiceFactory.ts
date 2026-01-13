import InMemorySaasAdminRepository from "../../repositories/in-memory/saas/InMemorySaasAdminRepository";
import SaasAdminService from "../../services/saas/SaasAdminService";

export const saasAdminRepository = new InMemorySaasAdminRepository();

export const saasAdminService = new SaasAdminService(saasAdminRepository);