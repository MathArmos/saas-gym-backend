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
import TenantGoalController from "../modules/tenant/controllers/TenantGoalController";
import DashboardController from "../modules/tenant/controllers/DashboardController";
import WellhubController from "../modules/tenant/controllers/WellhubController";
import { AccessControlController } from "../modules/accessControl/controllers";
import { authMiddleware, roleMiddleware } from "../middlewares";
import { rateLimiter } from "../middlewares/rateLimiter";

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
const tenantGoalController = new TenantGoalController();
const dashboardController = new DashboardController();
const wellhubController = new WellhubController();

// ==== Auth Routes (Public)
routes.post('/api/auth/login', authController.login);
routes.get('/api/auth/me', authMiddleware, authController.me);

// ==== Tenant Routes (SUPER_ADMIN only for write, SUPER_ADMIN/SUPPORT for read)
routes.post('/api/saas/tenants',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    tenantController.createTenant
);

routes.get('/api/saas/tenants',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    tenantController.getAllTenants
);

routes.get('/api/saas/tenants/:id',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    tenantController.getTenantById
);

routes.put('/api/saas/tenants/:id',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    tenantController.updateTenant
);

routes.patch('/api/saas/tenants/:id/archive',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    tenantController.archiveTenant
);

// ==== SaasAdmin Routes (SUPER_ADMIN only)
routes.post('/api/saas/admin',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasAdminController.createSaasAdmin
);

routes.get('/api/saas/admin',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasAdminController.getAllSaasAdmin
);

routes.get('/api/saas/admin/:id',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasAdminController.getSaasAdminById
);

routes.put('/api/saas/admin/:id',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasAdminController.updateSaasAdmin
);

routes.patch('/api/saas/admin/:id/archive',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasAdminController.archiveSaasAdmin
);

// ==== SaasPlan (SUPER_ADMIN only for write, SUPER_ADMIN/SUPPORT for read)
routes.post('/api/saas/plans',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasPlanController.createSaasPlan
);

routes.get('/api/saas/plans',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasPlanController.getAllSaasPlans
);

routes.get('/api/saas/plans/:id',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasPlanController.getSaasPlanById
);

routes.put('/api/saas/plans/:id',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasPlanController.updateSaasPlan
);

routes.patch('/api/saas/plans/:id/archive',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasPlanController.archiveSaasPlan
);

// ==== Subscription
routes.post('/api/saas/subscriptions',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasSubscriptionController.createSubscription
);

routes.get('/api/saas/subscriptions',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasSubscriptionController.getAllSubscriptions
);

routes.get('/api/saas/subscriptions/:id',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN', 'SUPPORT']),
    saasSubscriptionController.getSubscriptionById
);

routes.put('/api/saas/subscriptions/:id',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasSubscriptionController.updateSubscription
);

routes.delete('/api/saas/subscriptions/:id',
    rateLimiter,
    authMiddleware,
    roleMiddleware(['SUPER_ADMIN']),
    saasSubscriptionController.cancelSubscription
);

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

// ==== Admin (Tenant)
routes.post('/api/tenant/admins', adminController.createAdmin);
routes.get('/api/tenant/admins', adminController.getAllAdmins);
routes.get('/api/tenant/admins/:id', adminController.getAdminById);
routes.put('/api/tenant/admins/:id', adminController.updateAdmin);
routes.patch('/api/tenant/admins/:id/archive', adminController.archiveAdmin);

// === User (Tenant)
routes.post('/api/tenant/users', userController.createUser);
routes.get('/api/tenant/users', userController.getAllUsers);
routes.get('/api/tenant/users/:id', userController.getUserById);
routes.put('/api/tenant/users/:id', userController.updateUser);
routes.patch('/api/tenant/users/:id/archive', userController.archiveUser);

// === Member (Tenant)
routes.post('/api/tenant/members', memberController.createMember);
routes.get('/api/tenant/members', memberController.getAllMembers);
routes.get('/api/tenant/members/:id', memberController.getMemberById);
routes.put('/api/tenant/members/:id', memberController.updateMember);
routes.delete('/api/tenant/members/:id/cancel', memberController.cancelMember);

// === Gateway Config (Tenant)
routes.post('/api/tenant/gateway/connect', gatewayConfigController.connectGateway);
routes.get('/api/tenant/gateway', gatewayConfigController.getGatewayConfig);
routes.put('/api/tenant/gateway', gatewayConfigController.updateGatewayConfig);
routes.post('/api/tenant/gateway/revalidate', gatewayConfigController.revalidateGateway);
routes.delete('/api/tenant/gateway', gatewayConfigController.disconnectGateway);
routes.get('/api/tenant/gateway/providers', gatewayConfigController.getAvailableProviders);
routes.get('/api/tenant/gateway/status', gatewayConfigController.checkGatewayStatus);

// === Payment (Tenant)
routes.post('/api/tenant/payments', paymentController.createPayment);
routes.get('/api/tenant/payments', paymentController.getAllPayments);
routes.get('/api/tenant/payments/:id', paymentController.getPaymentById);
routes.get('/api/tenant/payments/member/:memberId', paymentController.getPaymentsByMemberId);
routes.put('/api/tenant/payments/:id', paymentController.updatePayment);
routes.patch('/api/tenant/payments/:id/mark-paid', paymentController.markAsPaid);
routes.patch('/api/tenant/payments/:id/cancel', paymentController.cancelPayment);
routes.post('/api/tenant/payments/:id/resend-notification', paymentController.resendNotification);

// === Dashboard (Tenant)
routes.get('/api/tenant/dashboard/summary', dashboardController.getSummary);
routes.get('/api/tenant/dashboard/charts', dashboardController.getCharts);

// === Goals (Tenant)
routes.post('/api/tenant/dashboard/goals', tenantGoalController.createGoal);
routes.get('/api/tenant/dashboard/goals', tenantGoalController.getAllGoals);
routes.get('/api/tenant/dashboard/goals/:id', tenantGoalController.getGoalById);
routes.put('/api/tenant/dashboard/goals/:id', tenantGoalController.updateGoal);
routes.delete('/api/tenant/dashboard/goals/:id', tenantGoalController.deleteGoal);

// === Wellhub Webhook (Public - no auth)
routes.post('/api/webhooks/wellhub/checkin', wellhubController.handleWebhookCheckin);

// === Wellhub (Tenant)
routes.get('/api/tenant/wellhub/checkins', wellhubController.getCheckins);
routes.get('/api/tenant/wellhub/config', wellhubController.getConfig);
routes.post('/api/tenant/wellhub/config', wellhubController.createOrUpdateConfig);
routes.get('/api/tenant/wellhub/users', wellhubController.getWellhubUsers);

// === Access Control (Tenant)
routes.post('/api/tenant/access-control/sync-member', AccessControlController.syncMember);
routes.post('/api/tenant/access-control/sync-all-members', AccessControlController.syncAllMembers);
routes.get('/api/tenant/access-control/logs/member/:memberId', AccessControlController.getMemberAccessLogs);
routes.get('/api/tenant/access-control/logs/device/:deviceId', AccessControlController.getDeviceAccessLogs);

export default routes;