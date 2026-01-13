import { Router } from "express";
import TenantController from "../../controllers/saas/TenantController";
import SaasAdminController from "../../controllers/saas/SaasAdminController";

const routes = Router();

const tenantController = new TenantController();
const saasAdminController = new SaasAdminController();
//==== Create Tenant
routes.post('/api/saas/tenants', tenantController.createTenant);
routes.get('/api/saas/tenants/:id', tenantController.getTenantById);
routes.put('/api/saas/tenants/:id', tenantController.updateTenant);
routes.patch('/api/saas/tenants/:id/archive', tenantController.archiveTenant);
routes.get('/api/saas/tenants', tenantController.getAllTenants);
// ==== Create SaasAdmin
routes.post('/api/saas/admin', saasAdminController.createSaasAdmin);

export default routes;