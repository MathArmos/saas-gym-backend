import { Router } from "express";
import TenantController from "../modules/saas/controllers/TenantController";
import SaasAdminController from "../modules/saas/controllers/SaasAdminController";
import SaasPlanController from "../modules/saas/controllers/SaasPlanController";
import SaasSubscriptionController from "../modules/saas/controllers/SaasSubscriptionController";

const routes = Router();

const tenantController = new TenantController();
const saasAdminController = new SaasAdminController();
const saasPlanController = new SaasPlanController();
const saasSubscriptionController = new SaasSubscriptionController();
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

// ==== SaasPlan
routes.post('/api/saas/plans', saasPlanController.createSaasPlan);

routes.get('/api/saas/plans', saasPlanController.getAllSaasPlans);
routes.get('/api/saas/plans/:id', saasPlanController.getSaasPlanById);

routes.put('/api/saas/plans/:id', saasPlanController.updateSaasPlan);
routes.patch('/api/saas/plans/:id/archive', saasPlanController.archiveSaasPlan);

// ==== Subscription
routes.post('/api/saas/subscription', saasSubscriptionController.createSaasSubscription);

export default routes;