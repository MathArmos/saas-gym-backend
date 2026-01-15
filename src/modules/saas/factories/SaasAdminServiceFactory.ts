import InMemorySaasAdminRepository from "../repositories/in-memory/InMemorySaasAdminRepository";
import SaasAdminService from "../services/SaasAdminService";

export const saasAdminRepository = new InMemorySaasAdminRepository();

export const saasAdminService = new SaasAdminService(saasAdminRepository);