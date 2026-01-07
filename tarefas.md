# Tarefas do Projeto

## [] Tarefa 6: Criar model ContractedPlan
- Criar model no schema.prisma com campos: id, tenantId, paymentPlanId, status, startDate, endDate, createdAt, updatedAt
- Criar enum ContractedPlanStatus: ACTIVE, SUSPENDED, CANCELLED
- Usar @@map("contracted_plans") para mapear nome da tabela
- Constraints: @@unique([tenantId, paymentPlanId]), @@index([tenantId])
- Executar migration
- Fazer commit da migration

## [] Tarefa 7: Criar model Modality
- Criar model no schema.prisma com campos: id, tenantId, name, isActive, createdAt, updatedAt
- Usar @@map("modalities") para mapear nome da tabela
- Constraints: @@unique([tenantId, name]), @@index([tenantId])
- Executar migration
- Fazer commit da migration

## [] Tarefa 8: Criar model Plan
- Criar model no schema.prisma com campos: id, tenantId, name, description, priceCents, interval, trialDays, isActive, modalityId, createdAt, updatedAt
- Criar enum PlanInterval: MONTHLY, QUARTERLY, SEMIANNUALLY, YEARLY
- Usar @@map("plans") para mapear nome da tabela
- Constraints: @@unique([tenantId, name]), @@index([tenantId, isActive])
- Executar migration
- Fazer commit da migration

## [] Tarefa 9: Criar model Member
- Criar model no schema.prisma com campos: id, tenantId, serialCatraca, name, cpf, birthDate, gender, address, phone, email, planId, enrollmentDate, membershipStartsAt, membershipExpiresAt, status, paymentMethod, asaasCustomerId, asaasSubscriptionId, createdByUserId, createdAt, updatedAt
- Criar enums: Gender (MALE, FEMALE, OTHER, PREFER_NOT_TO_SAY), MemberStatus (PENDING, ACTIVE, EXPIRED, OVERDUE, CANCELLED), PaymentMethod (PIX, CREDIT_CARD, DEBIT_ACCOUNT, BOLETO)
- Usar @@map("members") para mapear nome da tabela
- Constraints: @@unique([tenantId, cpf]), @@unique([tenantId, email]), @@unique([tenantId, serialCatraca]), @@index([tenantId, status]), @@index([tenantId, membershipExpiresAt])
- Executar migration
- Fazer commit da migration

## [] Tarefa 10: Criar model Payment
- Criar model no schema.prisma com campos: id, tenantId, memberId, amountCents, dueDate, paymentDate, description, asaasPaymentId, asaasInvoiceUrl, status, markedAsPaidBy, markedAsPaidAt, createdAt, updatedAt
- Criar enum PaymentStatus: PENDING, CONFIRMED, OVERDUE, REFUNDED, MANUAL, CANCELLED
- Usar @@map("payments") para mapear nome da tabela
- Constraints: @@unique([tenantId, asaasPaymentId]), @@index([tenantId, memberId, dueDate]), @@index([tenantId, status])
- Executar migration
- Fazer commit da migration

## [] Tarefa 11: Criar model WebhookLog
- Criar model no schema.prisma com campos: id, tenantId, event, payload, processed, error, createdAt
- Usar @@map("webhook_logs") para mapear nome da tabela
- Constraints: @@index([tenantId, processed]), @@index([tenantId, createdAt])
- Executar migration
- Fazer commit da migration



---




## [✅] Tarefas Concluídas

### Tarefa 1: Configurar Prisma ORM
**Data:** 2025
**Commit:** 5a3973d

**O que foi feito:**
- ✅ Instaladas dependências: prisma, @prisma/client
- ✅ Criado prisma/schema.prisma com generator e datasource
- ✅ Configurado PostgreSQL no prisma.config.ts
- ✅ Criado .env com DATABASE_URL (postgresql://root:123@localhost:3306/DB)
- ✅ Criada instância singleton do PrismaClient em src/database/prisma.ts
- ✅ Ajustado tsconfig.json com moduleResolution: bundler
- ✅ Migração inicial executada (banco sincronizado)

---

### Tarefa 2: Criar model Tenant
**Data:** 2025
**Commit:** 2f123fb
**Migration:** 20260107002720_create_tenant_table

**O que foi feito:**
- ✅ Criado model Tenant no schema.prisma (SEM relações)
- ✅ Campos: id, addressId, cnpj, name, email, phone, slug, asaasApiKey, isActive, createdAt, updatedAt
- ✅ Constraints: cnpj @unique, email @unique, slug @unique
- ✅ @@map("tenants") aplicado
- ✅ Migration executada e commitada

---

### Tarefa 3: Criar model Admin
**Data:** 2025
**Commit:** 95a363a
**Migration:** 20260107003754_create_admin_table

**O que foi feito:**
- ✅ Criado model Admin no schema.prisma (SEM relações)
- ✅ Campos: id, tenantId, email, password, name, phone, role, isActive, createdAt, updatedAt
- ✅ Enum Role criado: ADMIN, MANAGER, TRAINER, RECEPTIONIST
- ✅ Constraints: @@unique([tenantId, email]), @@index([tenantId])
- ✅ @@map("admins") aplicado
- ✅ Migration executada e commitada

---

### Tarefa 4: Criar model User
**Data:** 2025
**Commit:** 497f405
**Migration:** 20260107004127_create_user_table

**O que foi feito:**
- ✅ Criado model User no schema.prisma (SEM relações)
- ✅ Campos: id, tenantId, email, password, name, phone, role, isActive, createdAt, updatedAt
- ✅ Usa enum Role compartilhado com Admin
- ✅ Constraints: @@unique([tenantId, email]), @@index([tenantId])
- ✅ @@map("users") aplicado
- ✅ Migration executada e commitada

---

### Tarefa 5: Criar model PaymentPlan
**Data:** 2025
**Commit:** 8af230f
**Migration:** 20260107010359_create_payment_plan_table

**O que foi feito:**
- ✅ Criado model PaymentPlan no schema.prisma (SEM relações)
- ✅ Campos: id, name, priceCents, paymentMethods, features, isActive, createdAt, updatedAt
- ✅ @@map("payment_plans") aplicado
- ✅ Migration executada e commitada











