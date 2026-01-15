import InMemorySaasPlanRepository from "../repositories/in-memory/InMemorySaasPlanRepository";
import { ICreateSaasPlan } from "../controllers/schemas/SaasPlanSchema";

class SaasPlanService {
    
    constructor(
        private readonly _inMemorySaasPlanRepository: InMemorySaasPlanRepository){}

    async createSaasPlan(data: ICreateSaasPlan) {
          // const existIntervalPlan = await this._inMemorySaasPlanRepository.findByInterval(data.interval);
    }
}

export default SaasPlanService;