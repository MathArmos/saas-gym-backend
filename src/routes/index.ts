import { Router } from "express";
import TenantController from "../modules/saas/controllers/TenantController";
import SaasAdminController from "../modules/saas/controllers/SaasAdminController";
import SaasPlanController from "../modules/saas/controllers/SaasPlanController";
import SaasSubscriptionController from "../modules/saas/controllers/SaasSubscriptionController";
import SaasWebhookController from "../modules/saas/controllers/SaasWebhookController";
import AuthController from "../modules/auth/controllers/AuthController";
import ModalityController from "../modules/tenant/controllers/ModalityController";
import PlanController from "../modules/tenant/controllers/PlanController";
import AdminController from "../modules/tenant/controllers/AdminController";
import UserController from "../modules/tenant/controllers/UserController";
import MemberController from "../modules/tenant/controllers/MemberController";
import GatewayConfigController from "../modules/tenant/controllers/GatewayConfigController";
import PaymentController from "../modules/tenant/controllers/PaymentController";
import PaymentWebhookController from "../modules/tenant/controllers/PaymentWebhookController";
import TenantGoalController from "../modules/tenant/controllers/TenantGoalController";
import DashboardController from "../modules/tenant/controllers/DashboardController";
import WellhubController from "../modules/tenant/controllers/WellhubController";
import { AccessControlController } from "../modules/accessControl/controllers";
import { authMiddleware, roleMiddleware, resolveTenantId } from "../middlewares";
import {
    loginRateLimiter,
    creationRateLimiter,
    mutationRateLimiter,
    readRateLimiter,
    dashboardRateLimiter
} from "../middlewares/rateLimiter";
import { asaasWebhookAuth } from "../middlewares/asaasWebhookAuth";
import { webhookRateLimiter } from "../middlewares/webhookRateLimiter";

const routes = Router();

const tenantController = new TenantController();
const saasAdminController = new SaasAdminController();
const saasPlanController = new SaasPlanController();
const saasSubscriptionController = new SaasSubscriptionController();
const saasWebhookController = new SaasWebhookController();
const authController = new AuthController();
const modalityController = new ModalityController();
const planController = new PlanController();
const adminController = new AdminController();
const userController = new UserController();
const memberController = new MemberController();
const gatewayConfigController = new GatewayConfigController();
const paymentController = new PaymentController();
const paymentWebhookController = new PaymentWebhookController();
const tenantGoalController = new TenantGoalController();
const dashboardController = new DashboardController();
const wellhubController = new WellhubController();
// ==== Auth Routes (Public)
routes.post('/api/auth/login', loginRateLimiter, authController.login);
routes.get('/api/auth/me', authMiddleware, authController.me);

// ==== Tenant Routes (SUPER_ADMIN only for write, SUPER_ADMIN/SUPPORT for read)
routes.post('/api/saas/tenants',
    creationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    tenantController.createTenant
);

routes.get('/api/saas/tenants',
    readRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    tenantController.getAllTenants
);

routes.get('/api/saas/tenants/:id',
    readRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    tenantController.getTenantById
);

routes.put('/api/saas/tenants/:id',
    mutationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    tenantController.updateTenant
);

routes.patch('/api/saas/tenants/:id/archive',
    mutationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    tenantController.archiveTenant
);

// ==== SaasAdmin Routes (SUPER_ADMIN only)
routes.post('/api/saas/admin',
    creationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasAdminController.createSaasAdmin
);

routes.get('/api/saas/admin',
    readRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasAdminController.getAllSaasAdmin
);

routes.get('/api/saas/admin/:id',
    readRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasAdminController.getSaasAdminById
);

routes.put('/api/saas/admin/:id',
    mutationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasAdminController.updateSaasAdmin
);

routes.patch('/api/saas/admin/:id/archive',
    mutationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasAdminController.archiveSaasAdmin
);

// ==== SaasPlan (SUPER_ADMIN only for write, SUPER_ADMIN/SUPPORT for read)
routes.post('/api/saas/plans',
    creationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasPlanController.createSaasPlan
);

routes.get('/api/saas/plans',
    readRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasPlanController.getAllSaasPlans
);

routes.get('/api/saas/plans/:id',
    readRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasPlanController.getSaasPlanById
);

routes.put('/api/saas/plans/:id',
    mutationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasPlanController.updateSaasPlan
);

routes.patch('/api/saas/plans/:id/archive',
    mutationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasPlanController.archiveSaasPlan
);

// ==== Subscription
routes.post('/api/saas/subscriptions',
    mutationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasSubscriptionController.createSubscription
);

routes.get('/api/saas/subscriptions',
    readRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasSubscriptionController.getAllSubscriptions
);

routes.get('/api/saas/subscriptions/:id',
    readRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasSubscriptionController.getSubscriptionById
);

routes.put('/api/saas/subscriptions/:id',
    mutationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasSubscriptionController.updateSubscription
);

routes.delete('/api/saas/subscriptions/:id',
    mutationRateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasSubscriptionController.cancelSubscription
);

// ==== Webhooks
routes.post('/api/saas/webhooks/asaas',
    webhookRateLimiter,
    asaasWebhookAuth,
    saasWebhookController.handleWebhook
);

// ============================================================================
// TENANT ROUTES (Academia)
// ============================================================================

// ==== Modality
routes.post('/api/tenant/modalities', creationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, modalityController.createModality);
routes.get('/api/tenant/modalities', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, modalityController.getAllModalities);
routes.get('/api/tenant/modalities/:id', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, modalityController.getModalityById);
routes.put('/api/tenant/modalities/:id', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, modalityController.updateModality);
routes.patch('/api/tenant/modalities/:id/archive', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, modalityController.archiveModality);

// ==== Plan (Tenant)
routes.post('/api/tenant/plans', creationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, planController.createPlan);
routes.get('/api/tenant/plans', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, planController.getAllPlans);
routes.get('/api/tenant/plans/:id', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, planController.getPlanById);
routes.put('/api/tenant/plans/:id', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, planController.updatePlan);
routes.patch('/api/tenant/plans/:id/archive', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, planController.archivePlan);

// ==== Admin (Tenant)
routes.post('/api/tenant/admins', creationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, adminController.createAdmin);
routes.get('/api/tenant/admins', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, adminController.getAllAdmins);
routes.get('/api/tenant/admins/:id', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, adminController.getAdminById);
routes.put('/api/tenant/admins/:id', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, adminController.updateAdmin);
routes.patch('/api/tenant/admins/:id/archive', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, adminController.archiveAdmin);

// === User (Tenant)
routes.post('/api/tenant/users', creationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, userController.createUser);
routes.get('/api/tenant/users', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, userController.getAllUsers);
routes.get('/api/tenant/users/:id', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, userController.getUserById);
routes.put('/api/tenant/users/:id', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, userController.updateUser);
routes.patch('/api/tenant/users/:id/archive', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, userController.archiveUser);

// === Member (Tenant)
routes.post('/api/tenant/members', creationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, memberController.createMember);
routes.get('/api/tenant/members', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, memberController.getAllMembers);
routes.get('/api/tenant/members/pending-sync', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, memberController.getPendingSync);
routes.get('/api/tenant/members/:id', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, memberController.getMemberById);
routes.put('/api/tenant/members/:id', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, memberController.updateMember);
routes.delete('/api/tenant/members/:id/cancel', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, memberController.cancelMember);
routes.patch('/api/tenant/members/:id/sync-gateway', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, memberController.syncGateway);

// === Gateway Config (Tenant)
routes.post('/api/tenant/gateway/connect', creationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, gatewayConfigController.connectGateway);
routes.get('/api/tenant/gateway', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, gatewayConfigController.getGatewayConfig);
routes.put('/api/tenant/gateway', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, gatewayConfigController.updateGatewayConfig);
routes.post('/api/tenant/gateway/revalidate', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, gatewayConfigController.revalidateGateway);
routes.delete('/api/tenant/gateway', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, gatewayConfigController.disconnectGateway);
routes.get('/api/tenant/gateway/providers', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), gatewayConfigController.getAvailableProviders);
routes.get('/api/tenant/gateway/status', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, gatewayConfigController.checkGatewayStatus);

// === Payment (Tenant)
routes.post('/api/tenant/payments', creationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, paymentController.createPayment);
routes.get('/api/tenant/payments', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, paymentController.getAllPayments);
routes.get('/api/tenant/payments/member/:memberId', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, paymentController.getPaymentsByMemberId);
routes.get('/api/tenant/payments/:id', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, paymentController.getPaymentById);
routes.put('/api/tenant/payments/:id', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, paymentController.updatePayment);
routes.patch('/api/tenant/payments/:id/mark-paid', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, paymentController.markAsPaid);
routes.patch('/api/tenant/payments/:id/cancel', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, paymentController.cancelPayment);
routes.post('/api/tenant/payments/:id/resend-notification', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, paymentController.resendNotification);
routes.post('/api/tenant/payments/:id/verify', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, paymentController.verifyPayment);

// === Dashboard (Tenant)
routes.get('/api/tenant/dashboard/summary', dashboardRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, dashboardController.getSummary);
routes.get('/api/tenant/dashboard/charts', dashboardRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, dashboardController.getCharts);

// === Goals (Tenant)
routes.post('/api/tenant/dashboard/goals', creationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, tenantGoalController.createGoal);
routes.get('/api/tenant/dashboard/goals', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, tenantGoalController.getAllGoals);
routes.get('/api/tenant/dashboard/goals/:id', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, tenantGoalController.getGoalById);
routes.put('/api/tenant/dashboard/goals/:id', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, tenantGoalController.updateGoal);
routes.delete('/api/tenant/dashboard/goals/:id', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, tenantGoalController.deleteGoal);

// === Wellhub Webhook (Public - no auth)
routes.post('/api/webhooks/wellhub/checkin', wellhubController.handleWebhookCheckin);

// === Payment Webhook (Public - authenticated)
routes.post('/api/webhooks/payments',
    webhookRateLimiter,
    asaasWebhookAuth,
    paymentWebhookController.handleWebhook
);

// === Wellhub (Tenant)
routes.get('/api/tenant/wellhub/checkins', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, wellhubController.getCheckins);
routes.get('/api/tenant/wellhub/config', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, wellhubController.getConfig);
routes.post('/api/tenant/wellhub/config', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, wellhubController.createOrUpdateConfig);
routes.get('/api/tenant/wellhub/users', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, wellhubController.getWellhubUsers);

// === Access Control (Tenant)
routes.post('/api/tenant/access-control/sync-member', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, AccessControlController.syncMember);
routes.post('/api/tenant/access-control/sync-all-members', mutationRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, AccessControlController.syncAllMembers);
routes.get('/api/tenant/access-control/logs/member/:memberId', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, AccessControlController.getMemberAccessLogs);
routes.get('/api/tenant/access-control/logs/device/:deviceId', readRateLimiter, authMiddleware, roleMiddleware(['ADMIN', 'SUPER_ADMIN']), resolveTenantId, AccessControlController.getDeviceAccessLogs);

export default routes;