import { Router } from "express";
import TenantController from "../../controllers/saas/TenantController";
import SaasAdminController from "../../controllers/saas/SaasAdminController";

const routes = Router();

const tenantController = new TenantController();
const saasAdminController = new SaasAdminController();
//==== Create Tenant
routes.post('/api/saas/tenants', tenantController.createTenant);

routes.get('/api/saas/tenants', tenantController.getAllTenants);
routes.get('/api/saas/tenants/:id', tenantController.getTenantById);

routes.put('/api/saas/tenants/:id', tenantController.updateTenant);
routes.patch('/api/saas/tenants/:id/archive', tenantController.archiveTenant);

// ==== Create SaasAdmin
routes.post('/api/saas/admin', saasAdminController.createSaasAdmin);

routes.get('/api/saas/admin', saasAdminController.getAllSaasAdmin);
routes.get('/api/saas/admin/:id', saasAdminController.getSaasAdminById);

routes.put('/api/saas/admin/:id', saasAdminController.updateSaasAdmin);
routes.patch('/api/saas/admin/:id/archive', saasAdminController.archiveSaasAdmin);

export default routes;