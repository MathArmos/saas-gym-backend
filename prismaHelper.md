// ============================================================================
// ARQUITETURA MULTI-TENANT - Tabelas do SaaS
// ============================================================================

model Tenant {
  id              String   @id @default(uuid())
  addressId       String
  cnpj            String   @unique
  name            String
  email           String   @unique
  phone           String
  slug            String   @unique
  asaasApiKey     String?  // Cada academia tem sua conta Asaas
  
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  // Relacionamentos
  users           User[]
  admins          Admin[]
  members         Member[]
  plans           Plan[]
  modalities      Modality[]
  payments        Payment[]
  contractedPlans ContractedPlan[]
  webhookLogs     WebhookLog[]
  
  @@map("tenants")
}

// ============================================================================
// PLANOS DO SAAS (catálogo global)
// ============================================================================

model PaymentPlan {
  id              String   @id @default(uuid())
  name            String   // "Básico", "Premium", "Enterprise"
  priceCents      Int      // Preço em centavos
  paymentMethods  String[] // ["PIX", "CREDIT_CARD", "BOLETO"]
  features        Json?    // Features do plano
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  contractedPlans ContractedPlan[]
  
  @@map("payment_plans")
}

model ContractedPlan {
  id            String   @id @default(uuid())
  tenantId      String
  paymentPlanId String
  status        ContractedPlanStatus @default(ACTIVE)
  startDate     DateTime @default(now())
  endDate       DateTime?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  @@unique([tenantId, paymentPlanId])
  @@index([tenantId])
  @@map("contracted_plans")
  
  tenant      Tenant      @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  paymentPlan PaymentPlan @relation(fields: [paymentPlanId], references: [id])
}

enum ContractedPlanStatus {
  ACTIVE
  SUSPENDED
  CANCELLED
}

// ============================================================================
// USUÁRIOS DO SISTEMA (por tenant)
// ============================================================================

model User {
  id        String   @id @default(uuid())
  tenantId  String
  email     String
  password  String   // Hash bcrypt
  name      String
  phone     String?
  role      Role     @default(MANAGER)
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@unique([tenantId, email])
  @@index([tenantId])
  @@map("users")
  
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
}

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
  
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade) < verificar o que seria onDelete: Cascade e retornar para mim aprovar a criação dessa tabela.
}

enum Role {
  ADMIN
  MANAGER
  TRAINER
  RECEPTIONIST
}

// ============================================================================
// MEMBROS (Alunos da Academia)
// ============================================================================

model Member {
  id                  String        @id @default(uuid())
  tenantId            String
  serialCatraca       String?       // ID da catraca
  name                String
  cpf                 String
  birthDate           DateTime
  gender              Gender?
  address             String?
  phone               String
  email               String
  planId              String
  enrollmentDate      DateTime      @default(now())
  membershipStartsAt  DateTime?     // Início da vigência
  membershipExpiresAt DateTime?     // Fim da vigência
  status              MemberStatus  @default(PENDING)
  paymentMethod       PaymentMethod
  asaasCustomerId     String?
  asaasSubscriptionId String?
  createdByUserId     String?       // Quem cadastrou
  
  createdAt           DateTime      @default(now())
  updatedAt           DateTime      @updatedAt
  
  @@unique([tenantId, cpf])
  @@unique([tenantId, email])
  @@unique([tenantId, serialCatraca])
  @@index([tenantId, status])
  @@index([tenantId, membershipExpiresAt])
  @@map("members")
  
  tenant   Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  plan     Plan      @relation(fields: [planId], references: [id])
  payments Payment[]
}

enum Gender {
  MALE
  FEMALE
  OTHER
  PREFER_NOT_TO_SAY
}

enum MemberStatus {
  PENDING       // Aguardando primeiro pagamento
  ACTIVE        // Ativo e em dia
  EXPIRED       // Vigência expirada
  OVERDUE       // Inadimplente
  CANCELLED     // Cancelado
}

enum PaymentMethod {
  PIX
  CREDIT_CARD
  DEBIT_ACCOUNT
  BOLETO
}

// ============================================================================
// MODALIDADES
// ============================================================================

model Modality {
  id        String   @id @default(uuid())
  tenantId  String
  name      String   // "Musculação", "Boxe", "Jiu-Jitsu"
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@unique([tenantId, name])
  @@index([tenantId])
  @@map("modalities")
  
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  plans  Plan[]
}

// ============================================================================
// PLANOS DA ACADEMIA (não confundir com PaymentPlan do SaaS)
// ============================================================================

model Plan {
  id          String   @id @default(uuid())
  tenantId    String
  name        String   // "Mensal Musculação", "Trimestral Boxe"
  description String?
  priceCents  Int      // Preço em centavos
  interval    PlanInterval
  trialDays   Int      @default(0)
  isActive    Boolean  @default(true)
  modalityId  String
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  @@unique([tenantId, name])
  @@index([tenantId, isActive])
  @@map("plans")
  
  tenant   Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  modality Modality @relation(fields: [modalityId], references: [id])
  members  Member[]
}

enum PlanInterval {
  MONTHLY
  QUARTERLY
  SEMIANNUALLY
  YEARLY
}

// ============================================================================
// PAGAMENTOS
// ============================================================================

model Payment {
  id               String        @id @default(uuid())
  tenantId         String        // 🔑 CRÍTICO: adicionar tenant
  memberId         String
  amountCents      Int
  dueDate          DateTime
  paymentDate      DateTime?
  description      String?
  asaasPaymentId   String?
  asaasInvoiceUrl  String?
  status           PaymentStatus @default(PENDING)
  markedAsPaidBy   String?       // ID do admin/user
  markedAsPaidAt   DateTime?
  
  createdAt        DateTime      @default(now())
  updatedAt        DateTime      @updatedAt
  
  @@unique([tenantId, asaasPaymentId])
  @@index([tenantId, memberId, dueDate])
  @@index([tenantId, status])
  @@map("payments")
  
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  member Member @relation(fields: [memberId], references: [id], onDelete: Cascade)
}

enum PaymentStatus {
  PENDING
  CONFIRMED
  OVERDUE
  REFUNDED
  MANUAL
  CANCELLED
}

// ============================================================================
// WEBHOOKS
// ============================================================================

model WebhookLog {
  id        String   @id @default(uuid())
  tenantId  String   // 🔑 Para rastrear de qual tenant é o webhook
  event     String   // "PAYMENT_CONFIRMED", "PAYMENT_OVERDUE"
  payload   Json
  processed Boolean  @default(false)
  error     String?
  createdAt DateTime @default(now())
  
  @@index([tenantId, processed])
  @@index([tenantId, createdAt])
  @@map("webhook_logs")
  
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
}// ============================================================================
// ARQUITETURA MULTI-TENANT - Tabelas do SaaS
// ============================================================================

model Tenant {
  id              String   @id @default(uuid())
  addressId       String
  cnpj            String   @unique
  name            String
  email           String   @unique
  phone           String
  slug            String   @unique
  asaasApiKey     String?  // Cada academia tem sua conta Asaas
  
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  // Relacionamentos
  users           User[]
  admins          Admin[]
  members         Member[]
  plans           Plan[]
  modalities      Modality[]
  payments        Payment[]
  contractedPlans ContractedPlan[]
  webhookLogs     WebhookLog[]
  
  @@map("tenants")
}

// ============================================================================
// PLANOS DO SAAS (catálogo global)
// ============================================================================

model PaymentPlan {
  id              String   @id @default(uuid())
  name            String   // "Básico", "Premium", "Enterprise"
  priceCents      Int      // Preço em centavos
  paymentMethods  String[] // ["PIX", "CREDIT_CARD", "BOLETO"]
  features        Json?    // Features do plano
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  contractedPlans ContractedPlan[]
  
  @@map("payment_plans")
}

model ContractedPlan {
  id            String   @id @default(uuid())
  tenantId      String
  paymentPlanId String
  status        ContractedPlanStatus @default(ACTIVE)
  startDate     DateTime @default(now())
  endDate       DateTime?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  @@unique([tenantId, paymentPlanId])
  @@index([tenantId])
  @@map("contracted_plans")
  
  tenant      Tenant      @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  paymentPlan PaymentPlan @relation(fields: [paymentPlanId], references: [id])
}

enum ContractedPlanStatus {
  ACTIVE
  SUSPENDED
  CANCELLED
}

// ============================================================================
// USUÁRIOS DO SISTEMA (por tenant)
// ============================================================================

model User {
  id        String   @id @default(uuid())
  tenantId  String
  email     String
  password  String   // Hash bcrypt
  name      String
  phone     String?
  role      Role     @default(MANAGER)
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@unique([tenantId, email])
  @@index([tenantId])
  @@map("users")
  
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
}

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
  
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
}

enum Role {
  ADMIN
  MANAGER
  TRAINER
  RECEPTIONIST
}

// ============================================================================
// MEMBROS (Alunos da Academia)
// ============================================================================

model Member {
  id                  String        @id @default(uuid())
  tenantId            String
  serialCatraca       String?       // ID da catraca
  name                String
  cpf                 String
  birthDate           DateTime
  gender              Gender?
  address             String?
  phone               String
  email               String
  planId              String
  enrollmentDate      DateTime      @default(now())
  membershipStartsAt  DateTime?     // Início da vigência
  membershipExpiresAt DateTime?     // Fim da vigência
  status              MemberStatus  @default(PENDING)
  paymentMethod       PaymentMethod
  asaasCustomerId     String?
  asaasSubscriptionId String?
  createdByUserId     String?       // Quem cadastrou
  
  createdAt           DateTime      @default(now())
  updatedAt           DateTime      @updatedAt
  
  @@unique([tenantId, cpf])
  @@unique([tenantId, email])
  @@unique([tenantId, serialCatraca])
  @@index([tenantId, status])
  @@index([tenantId, membershipExpiresAt])
  @@map("members")
  
  tenant   Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  plan     Plan      @relation(fields: [planId], references: [id])
  payments Payment[]
}

enum Gender {
  MALE
  FEMALE
  OTHER
  PREFER_NOT_TO_SAY
}

enum MemberStatus {
  PENDING       // Aguardando primeiro pagamento
  ACTIVE        // Ativo e em dia
  EXPIRED       // Vigência expirada
  OVERDUE       // Inadimplente
  CANCELLED     // Cancelado
}

enum PaymentMethod {
  PIX
  CREDIT_CARD
  DEBIT_ACCOUNT
  BOLETO
}

// ============================================================================
// MODALIDADES
// ============================================================================

model Modality {
  id        String   @id @default(uuid())
  tenantId  String
  name      String   // "Musculação", "Boxe", "Jiu-Jitsu"
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@unique([tenantId, name])
  @@index([tenantId])
  @@map("modalities")
  
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  plans  Plan[]
}

// ============================================================================
// PLANOS DA ACADEMIA (não confundir com PaymentPlan do SaaS)
// ============================================================================

model Plan {
  id          String   @id @default(uuid())
  tenantId    String
  name        String   // "Mensal Musculação", "Trimestral Boxe"
  description String?
  priceCents  Int      // Preço em centavos
  interval    PlanInterval
  trialDays   Int      @default(0)
  isActive    Boolean  @default(true)
  modalityId  String
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  @@unique([tenantId, name])
  @@index([tenantId, isActive])
  @@map("plans")
  
  tenant   Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  modality Modality @relation(fields: [modalityId], references: [id])
  members  Member[]
}

enum PlanInterval {
  MONTHLY
  QUARTERLY
  SEMIANNUALLY
  YEARLY
}

// ============================================================================
// PAGAMENTOS
// ============================================================================

model Payment {
  id               String        @id @default(uuid())
  tenantId         String        // 🔑 CRÍTICO: adicionar tenant
  memberId         String
  amountCents      Int
  dueDate          DateTime
  paymentDate      DateTime?
  description      String?
  asaasPaymentId   String?
  asaasInvoiceUrl  String?
  status           PaymentStatus @default(PENDING)
  markedAsPaidBy   String?       // ID do admin/user
  markedAsPaidAt   DateTime?
  
  createdAt        DateTime      @default(now())
  updatedAt        DateTime      @updatedAt
  
  @@unique([tenantId, asaasPaymentId])
  @@index([tenantId, memberId, dueDate])
  @@index([tenantId, status])
  @@map("payments")
  
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  member Member @relation(fields: [memberId], references: [id], onDelete: Cascade)
}

enum PaymentStatus {
  PENDING
  CONFIRMED
  OVERDUE
  REFUNDED
  MANUAL
  CANCELLED
}

// ============================================================================
// WEBHOOKS
// ============================================================================

model WebhookLog {
  id        String   @id @default(uuid())
  tenantId  String   // 🔑 Para rastrear de qual tenant é o webhook
  event     String   // "PAYMENT_CONFIRMED", "PAYMENT_OVERDUE"
  payload   Json
  processed Boolean  @default(false)
  error     String?
  createdAt DateTime @default(now())
  
  @@index([tenantId, processed])
  @@index([tenantId, createdAt])
  @@map("webhook_logs")
  
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
}
