import { Router } from "express";
import TenantController from "../../controllers/saas/TenantController";

const routes = Router();

const tenantController = new TenantController();

routes.post('/api/saas/tenants', tenantController.createTenant);

export default routes;