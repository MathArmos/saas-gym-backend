# Tarefas do Projeto

## Próximas Tarefas

### Adicionar Relações aos Models
- Adicionar todas as relações entre os models criados
- Executar migration final
- Fazer commit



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

---

### Tarefa 6: Criar model ContractedPlan
**Data:** 2025
**Commit:** dfefaa3
**Migration:** 20260107011155_create_contracted_plan_table

**O que foi feito:**
- ✅ Criado model ContractedPlan (SEM relações)
- ✅ Enum ContractedPlanStatus: ACTIVE, SUSPENDED, CANCELLED
- ✅ Constraints: @@unique([tenantId, paymentPlanId]), @@index([tenantId])

---

### Tarefa 7: Criar model Modality
**Data:** 2025
**Commit:** 14de3b3
**Migration:** 20260107011213_create_modality_table

**O que foi feito:**
- ✅ Criado model Modality (SEM relações)
- ✅ Constraints: @@unique([tenantId, name]), @@index([tenantId])

---

### Tarefa 8: Criar model Plan
**Data:** 2025
**Commit:** cbca84d
**Migration:** 20260107011229_create_plan_table

**O que foi feito:**
- ✅ Criado model Plan (SEM relações)
- ✅ Enum PlanInterval: MONTHLY, QUARTERLY, SEMIANNUALLY, YEARLY
- ✅ Constraints: @@unique([tenantId, name]), @@index([tenantId, isActive])

---

### Tarefa 9: Criar model Member
**Data:** 2025
**Commit:** d0e681a
**Migration:** 20260107011249_create_member_table

**O que foi feito:**
- ✅ Criado model Member (SEM relações)
- ✅ Enums: Gender, MemberStatus, PaymentMethod
- ✅ Constraints: @@unique([tenantId, cpf]), @@unique([tenantId, email]), @@unique([tenantId, serialCatraca])

---

### Tarefa 10: Criar model Payment
**Data:** 2025
**Commit:** e364fe9
**Migration:** 20260107011315_create_payment_table

**O que foi feito:**
- ✅ Criado model Payment (SEM relações)
- ✅ Enum PaymentStatus: PENDING, CONFIRMED, OVERDUE, REFUNDED, MANUAL, CANCELLED
- ✅ Constraints: @@unique([tenantId, asaasPaymentId]), índices compostos

---

### Tarefa 11: Criar model WebhookLog
**Data:** 2025
**Commit:** 53e297d
**Migration:** 20260107011433_create_webhook_log_table

**O que foi feito:**
- ✅ Criado model WebhookLog (SEM relações)
- ✅ Constraints: @@index([tenantId, processed]), @@index([tenantId, createdAt])











