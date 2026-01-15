import InMemorySaasPlanRepository from "../repositories/in-memory/InMemorySaasPlanRepository";
import SaasPlanService from "../services/SaasPlanService";

export const saasPlanRepository = new InMemorySaasPlanRepository();

export const saasPlanService = new SaasPlanService(saasPlanRepository);