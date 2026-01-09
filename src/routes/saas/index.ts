import { Router } from "express";
import TenantController from "../../controllers/saas/TenantController";

const routes = Router();

const tenantController = new TenantController();

routes.post('/api/saas/tenants', tenantController.createTenant);
routes.get('/api/saas/tenants/:id', tenantController.getTenantById);
routes.get('/api/saas/tenants', tenantController.getAllTenants);

export default routes;