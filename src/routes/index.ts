import { Router } from "express";
import TenantController from "../modules/saas/controllers/TenantController";
import SaasAdminController from "../modules/saas/controllers/SaasAdminController";
import SaasPlanController from "../modules/saas/controllers/SaasPlanController";
import SaasSubscriptionController from "../modules/saas/controllers/SaasSubscriptionController";
import SaasWebhookController from "../modules/saas/controllers/SaasWebhookController";
import AuthController from "../modules/auth/controllers/AuthController";
import ModalityController from "../modules/tenant/controllers/ModalityController";
import PlanController from "../modules/tenant/controllers/PlanController";
import { authMiddleware } from "../middlewares";

const routes = Router();

const tenantController = new TenantController();
const saasAdminController = new SaasAdminController();
const saasPlanController = new SaasPlanController();
const saasSubscriptionController = new SaasSubscriptionController();
const saasWebhookController = new SaasWebhookController();
const authController = new AuthController();
const modalityController = new ModalityController();
const planController = new PlanController();

// ==== Auth Routes (Public)
routes.post('/api/auth/login', authController.login);
routes.get('/api/auth/me', authMiddleware, authController.me);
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
routes.post('/api/saas/subscriptions', saasSubscriptionController.createSubscription);
routes.get('/api/saas/subscriptions', saasSubscriptionController.getAllSubscriptions);
routes.get('/api/saas/subscriptions/:id', saasSubscriptionController.getSubscriptionById);
routes.put('/api/saas/subscriptions/:id', saasSubscriptionController.updateSubscription);
routes.delete('/api/saas/subscriptions/:id', saasSubscriptionController.cancelSubscription);

// ==== Webhooks
routes.post('/api/saas/webhooks/asaas', saasWebhookController.handleWebhook);

// ============================================================================
// TENANT ROUTES (Academia)
// ============================================================================

// ==== Modality
routes.post('/api/tenant/modalities', modalityController.createModality);
routes.get('/api/tenant/modalities', modalityController.getAllModalities);
routes.get('/api/tenant/modalities/:id', modalityController.getModalityById);
routes.put('/api/tenant/modalities/:id', modalityController.updateModality);
routes.patch('/api/tenant/modalities/:id/archive', modalityController.archiveModality);

// ==== Plan (Tenant)
routes.post('/api/tenant/plans', planController.createPlan);
routes.get('/api/tenant/plans', planController.getAllPlans);
routes.get('/api/tenant/plans/:id', planController.getPlanById);
routes.put('/api/tenant/plans/:id', planController.updatePlan);
routes.patch('/api/tenant/plans/:id/archive', planController.archivePlan);

export default routes;