import { Router, Request, Response } from "express";

import PlansController from "./controllers/tenant/PlansController";

const routes = Router(); 

const plansController = new PlansController();

routes.post('/plan', plansController.add);

export default routes;