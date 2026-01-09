import { Router } from "express";
import TenantController from "../../controllers/saas/TenantController";

const routes = Router();

const tenantController = new TenantController();

routes.post('/api/saas/tenants', tenantController.createTenant);
routes.get('/api/saas/tenants/:id', tenantController.getTenantById);
routes.put('/api/saas/tenants/:id', tenantController.updateTenant);
routes.patch('/api/saas/tenants/:id/archive', tenantController.archiveTenant);
routes.get('/api/saas/tenants', tenantController.getAllTenants);

export default routes;