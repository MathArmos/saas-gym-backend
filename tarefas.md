# Tarefas do Projeto

## [] Tarefa 5: Criar model PaymentPlan
- Criar model no schema.prisma com campos: id, name, priceCents,
paymentMethods, features, isActive, createdAt, updateAt..
- Fazer relação com ContractedPlan exemplo > contractedPlans ContractedPlan[]
- Usar @@map("contractedPlan") para mapear nome da tabela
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











