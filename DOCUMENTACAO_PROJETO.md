# Documentação do Projeto - Backend Academia Exemplo

## Visão Geral
Sistema ERP SaaS Multi-Tenant para academias, desenvolvido com Node.js, TypeScript, Express e Prisma ORM.

## Arquitetura
**CSMR (Controller, Service, Models, Repositories) + Factories**

### Estrutura de Pastas
```
src/
├── controllers/     # Recebe requisições e valida com Yup
├── services/        # Regras de negócio
├── models/          # Interfaces TypeScript
├── repositories/    # Camada de persistência (Prisma)
├── factories/       # Instâncias das classes
├── database/        # Configuração do Prisma
└── routes/          # Rotas por domínio
```

---

## Configurações Realizadas

### ✅ Tarefa 1: Configurar Prisma ORM
**Data:** 2025  
**Commit:** `5a3973d`

**Arquivos criados:**
- `prisma/schema.prisma` - Schema do Prisma
- `prisma.config.ts` - Configuração do Prisma 7
- `src/database/prisma.ts` - Instância singleton do PrismaClient
- `.env` - Variáveis de ambiente

**Configurações:**
- **Banco de dados:** PostgreSQL (Docker)
- **Conexão:** `postgresql://root:123@localhost:3306/DB`
- **Generator:** prisma-client-js
- **Datasource:** PostgreSQL

**Dependências instaladas:**
- `prisma@^7.2.0`
- `@prisma/client@^7.2.0`

**Observações:**
- Prisma 7 usa `prisma.config.ts` para configuração
- Instância única do PrismaClient compartilhada por todos os repositories
- TypeScript configurado com `moduleResolution: bundler`

---

### ✅ Tarefa 2: Criar model Tenant
**Data:** 2025  
**Commit:** `2f123fb`  
**Migration:** `20260107002720_create_tenant_table`

**Model criado:**
```prisma
model Tenant {
  id          String   @id @default(uuid())
  addressId   String
  cnpj        String   @unique
  name        String
  email       String   @unique
  phone       String
  slug        String   @unique
  asaasApiKey String?
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("tenants")
}
```

**Observações:**
- Model criado SEM relações (serão adicionadas posteriormente)
- Constraints de unicidade: cnpj, email, slug
- Campo asaasApiKey opcional para integração futura

---

### ✅ Tarefa 3: Criar model Admin
**Data:** 2025  
**Commit:** `95a363a`  
**Migration:** `20260107003754_create_admin_table`

**Model criado:**
```prisma
model Admin {
  id        String   @id @default(uuid())
  tenantId  String
  email     String
  password  String
  name      String
  phone     String?
  role      Role     @default(ADMIN)
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([tenantId, email])
  @@index([tenantId])
  @@map("admins")
}

enum Role {
  ADMIN
  MANAGER
  TRAINER
  RECEPTIONIST
}
```

**Observações:**
- Model criado SEM relações (serão adicionadas posteriormente)
- Enum Role compartilhado entre Admin e User
- Constraint composta: email único por tenant
- Índice em tenantId para performance em queries multi-tenant

---

### ✅ Tarefa 4: Criar model User
**Data:** 2025  
**Commit:** `497f405`  
**Migration:** `20260107004127_create_user_table`

**Model criado:**
```prisma
model User {
  id        String   @id @default(uuid())
  tenantId  String
  email     String
  password  String
  name      String
  phone     String?
  role      Role     @default(MANAGER)
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([tenantId, email])
  @@index([tenantId])
  @@map("users")
}
```

**Observações:**
- Model criado SEM relações (serão adicionadas posteriormente)
- Usa enum Role compartilhado com Admin
- Role padrão: MANAGER (diferente de Admin que é ADMIN)
- Mesma estrutura de constraints do Admin para consistência

---

### ✅ Tarefa 5: Criar model PaymentPlan
**Data:** 2025  
**Commit:** `8af230f`  
**Migration:** `20260107010359_create_payment_plan_table`

**Model criado:**
```prisma
model PaymentPlan {
  id             String   @id @default(uuid())
  name           String
  priceCents     Int
  paymentMethods String[]
  features       Json?
  isActive       Boolean  @default(true)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  @@map("payment_plans")
}
```

**Observações:**
- Catálogo global de planos do SaaS (não confundir com Plan da academia)
- paymentMethods como array de strings
- features como JSON para flexibilidade

---

### ✅ Tarefa 6: Criar model ContractedPlan
**Data:** 2025  
**Commit:** `dfefaa3`  
**Migration:** `20260107011155_create_contracted_plan_table`

**Model criado:**
```prisma
model ContractedPlan {
  id            String                 @id @default(uuid())
  tenantId      String
  paymentPlanId String
  status        ContractedPlanStatus   @default(ACTIVE)
  startDate     DateTime               @default(now())
  endDate       DateTime?
  createdAt     DateTime               @default(now())
  updatedAt     DateTime               @updatedAt

  @@unique([tenantId, paymentPlanId])
  @@index([tenantId])
  @@map("contracted_plans")
}

enum ContractedPlanStatus {
  ACTIVE
  SUSPENDED
  CANCELLED
}
```

**Observações:**
- Liga tenant ao plano contratado do SaaS
- Constraint: um tenant só pode ter um plano ativo

---

### ✅ Tarefa 7: Criar model Modality
**Data:** 2025  
**Commit:** `14de3b3`  
**Migration:** `20260107011213_create_modality_table`

**Model criado:**
```prisma
model Modality {
  id        String   @id @default(uuid())
  tenantId  String
  name      String
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([tenantId, name])
  @@index([tenantId])
  @@map("modalities")
}
```

**Observações:**
- Modalidades da academia (Musculação, Boxe, Jiu-Jitsu, etc)
- Nome único por tenant

---

### ✅ Tarefa 8: Criar model Plan
**Data:** 2025  
**Commit:** `cbca84d`  
**Migration:** `20260107011229_create_plan_table`

**Model criado:**
```prisma
model Plan {
  id          String       @id @default(uuid())
  tenantId    String
  name        String
  description String?
  priceCents  Int
  interval    PlanInterval
  trialDays   Int          @default(0)
  isActive    Boolean      @default(true)
  modalityId  String
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  @@unique([tenantId, name])
  @@index([tenantId, isActive])
  @@map("plans")
}

enum PlanInterval {
  MONTHLY
  QUARTERLY
  SEMIANNUALLY
  YEARLY
}
```

**Observações:**
- Planos da academia (não confundir com PaymentPlan do SaaS)
- Preço em centavos para evitar problemas com ponto flutuante
- Suporte a período de trial

---

### ✅ Tarefa 9: Criar model Member
**Data:** 2025  
**Commit:** `d0e681a`  
**Migration:** `20260107011249_create_member_table`

**Model criado:**
```prisma
model Member {
  id                  String        @id @default(uuid())
  tenantId            String
  serialCatraca       String?
  name                String
  cpf                 String
  birthDate           DateTime
  gender              Gender?
  address             String?
  phone               String
  email               String
  planId              String
  enrollmentDate      DateTime      @default(now())
  membershipStartsAt  DateTime?
  membershipExpiresAt DateTime?
  status              MemberStatus  @default(PENDING)
  paymentMethod       PaymentMethod
  asaasCustomerId     String?
  asaasSubscriptionId String?
  createdByUserId     String?
  createdAt           DateTime      @default(now())
  updatedAt           DateTime      @updatedAt

  @@unique([tenantId, cpf])
  @@unique([tenantId, email])
  @@unique([tenantId, serialCatraca])
  @@index([tenantId, status])
  @@index([tenantId, membershipExpiresAt])
  @@map("members")
}

enum Gender {
  MALE
  FEMALE
  OTHER
  PREFER_NOT_TO_SAY
}

enum MemberStatus {
  PENDING
  ACTIVE
  EXPIRED
  OVERDUE
  CANCELLED
}

enum PaymentMethod {
  PIX
  CREDIT_CARD
  DEBIT_ACCOUNT
  BOLETO
}
```

**Observações:**
- Alunos da academia
- Múltiplas constraints de unicidade por tenant
- Integração com Asaas para pagamentos
- Índices para queries de status e vencimento

---

### ✅ Tarefa 10: Criar model Payment
**Data:** 2025  
**Commit:** `e364fe9`  
**Migration:** `20260107011315_create_payment_table`

**Model criado:**
```prisma
model Payment {
  id              String        @id @default(uuid())
  tenantId        String
  memberId        String
  amountCents     Int
  dueDate         DateTime
  paymentDate     DateTime?
  description     String?
  asaasPaymentId  String?
  asaasInvoiceUrl String?
  status          PaymentStatus @default(PENDING)
  markedAsPaidBy  String?
  markedAsPaidAt  DateTime?
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@unique([tenantId, asaasPaymentId])
  @@index([tenantId, memberId, dueDate])
  @@index([tenantId, status])
  @@map("payments")
}

enum PaymentStatus {
  PENDING
  CONFIRMED
  OVERDUE
  REFUNDED
  MANUAL
  CANCELLED
}
```

**Observações:**
- Controle de pagamentos dos membros
- Integração com Asaas
- Suporte a pagamento manual
- Índices compostos para performance

---

### ✅ Tarefa 11: Criar model WebhookLog
**Data:** 2025  
**Commit:** `53e297d`  
**Migration:** `20260107011433_create_webhook_log_table`

**Model criado:**
```prisma
model WebhookLog {
  id        String   @id @default(uuid())
  tenantId  String
  event     String
  payload   Json
  processed Boolean  @default(false)
  error     String?
  createdAt DateTime @default(now())

  @@index([tenantId, processed])
  @@index([tenantId, createdAt])
  @@map("webhook_logs")
}
```

**Observações:**
- Log de webhooks do Asaas
- Payload como JSON para flexibilidade
- Índices para queries de processamento e auditoria

---

## Stack Tecnológica

### Backend
- **Runtime:** Node.js
- **Linguagem:** TypeScript
- **Framework:** Express 5
- **ORM:** Prisma 7
- **Banco de dados:** PostgreSQL
- **Validação:** Yup
- **Autenticação:** JWT (jsonwebtoken)
- **Criptografia:** bcrypt

### DevOps
- **Containerização:** Docker (PostgreSQL)
- **Versionamento:** Git/GitHub
- **Branch strategy:** main + develop

### Testes
- **Framework:** Jest
- **Tipo:** Testes de integração
- **Biblioteca auxiliar:** Supertest

---

## Padrões de Desenvolvimento

### Multi-Tenant
- Todos os models com `tenantId`
- TenantId passado em cada método do repository
- Middleware extrai tenantId do JWT/header

### Inversão de Dependências
- Services recebem repositories no constructor
- Repositories recebem PrismaClient no constructor
- Factories instanciam e injetam dependências

### Validação
- Schemas Yup strict
- Um schema por ação (create, update, delete)
- Validação no controller com try/catch

### Nomenclatura
- Código em inglês
- Classes em PascalCase
- Métodos em camelCase
- Arquivos em PascalCase

---
