# Tarefas do Projeto

## [] Tarefa 1: Configurar Prisma ORM
- Instalar dependências do Prisma (prisma e prisma/client)
- Criar arquivo de configuração do Prisma (schema.prisma)
- Configurar datasource PostgreSQL usando variáveis do .env
- Configurar generator do Prisma Client
- Criar arquivo .env com variáveis de conexão do banco local
- Criar instância única do PrismaClient para ser compartilhada
pelos repositories
- Executar migração inicial do Prisma

**Dados necessários:**
- DATABASE_URL no formato: postgresql://
usuario:senha@localhost:5432/nome_do_banco

## [] Tarefa 2: Cria model Tenant
- Criar model no schema.prisma com campos: id, adress_id, cnpj,
name, email, phone, slug?, 

// ============================================================================
// ARQUITETURA MULTI-TENANT        Essas tabelas são exclusivamente para quem contratar o meu Saas.
// ============================================================================

model Tenant {
  id              String   @id @default(uuid())
  adress_id       String
  cnpj            String
  name            String
  email           String
  phone           String
  slug            String   @unique
  asaasApiKey     String?  // Cada academia tem sua conta Asaas
  
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
  
  users           User[]
  members         Member[]
  plans           Plan[]
  modalities      Modality[]
  payments        Payment[]
}

model PaymentPlans {
    id                     String
    name                   String                
    price                  String
    payment_methods        String
}

model User {
  id        String   @id @default(uuid())
  tenantId  String
  email     String
  password  String
  name      String
  phone     String
  role      Role
  
  @@unique([tenantId, email])
  @@index([tenantId])

  tenant    Tenant   @relation(fields: [tenantId], references: [id])
}

model Admin {
  id        String   @id @default(uuid())
  tenantId  String
  email     String
  password  String
  name      String
  phone     String
  role      Role
  
  @@unique([tenantId, email])
  @@index([tenantId])

  tenant    Tenant   @relation(fields: [tenantId], references: [id])
}

model ContractedPlans {
    id              String      @id @default(uuid())
    tenant_id       String
    payment_plan_id String
    status          Boolean

    @@unique([tenantId, email])
    @@index([tenantId])

    tenant    Tenant   @relation(fields: [tenantId], references: [id])
    payment_plan_id Payment @relation(fields: [payment_plan_id], references: [id])
}















// ============================================================================
// MEMBROS
// ============================================================================

model Member {
  id                  String        @id @default(uuid())
  tenant_id           Tenant dono do registro
  serialCatraca       String?       @unique  // ID da catraca
  name                String
  cpf                 String        @unique
  birthDate           DateTime
  gender              String?        // "masculino" | "feminino" | "outro"
  address             String?
  phone               String
  email               String        @unique
  planId              String
  enrollmentDate      DateTime      @default(now())  // data_matricula
  membershipStartsAt  DateTime?     // Início da vigência (após pagamento)
  membershipExpiresAt DateTime?     // Fim da vigência
  status              MemberStatus  @default(PENDING)
  paymentMethod       PaymentMethod // "pix" | "credit_card" | "debit_account"
  asaasCustomerId     String?       @unique
  asaasSubscriptionId String?       @unique
  
  createdAt           DateTime      @default(now())
  updatedAt           DateTime      @updatedAt
  created_by_tenant  -- 🔑 Tenant que criou o registro
created_by_user_id -- opcional (quem exatamente criou)
  
  // Relacionamentos
  payments            Payment[]
  
  @@map("members")
  @@unique([tenantId, email])
  @@index([tenantId])

  tenant    Tenant   @relation(fields: [tenantId], references: [id])
  plan                Plan          @relation(fields: [planId], references: [id])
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
}

// ============================================================================
// MODALIDADES
// ============================================================================

model Modality {
  id        String   @id @default(uuid())
  tenant_id String    
  name      String   @unique  // "Musculação", "Boxe", "Jiu-Jitsu", "Muay Thai"
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  plans     Plan[]
  
  @@map("modalities")
  @@unique([tenantId, email])
  @@index([tenantId])

  tenant    Tenant   @relation(fields: [tenantId], references: [id])
}

// ============================================================================
// PLANOS
// ============================================================================

model Plan {
  id              String    @id @default(uuid())
  tenant_id       String
  name            String    // "Mensal Musculação", "Trimestral Boxe"
  description     String?
  priceCents      Int       // Preço em centavos (ex: 9990 = R$ 99,90)
  interval        String    // "MONTHLY" | "QUARTERLY" | "SEMIANNUALLY" | "YEARLY"
  trialDays       Int       @default(0)  // Dias de teste grátis
  isActive        Boolean   @default(true)
  modalityId      String
  
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  


  members         Member[]
  
  @@map("plans")
  @@unique([tenantId, email])
  @@index([tenantId])

  tenant    Tenant   @relation(fields: [tenantId], references: [id])
  modality        Modality  @relation(fields: [modalityId], references: [id])
}


// ============================================================================
// PAGAMENTOS
// ============================================================================

model Payment {
  id                String        @id @default(uuid())
  memberId          String
  amountCents       Int           // Valor em centavos
  dueDate           DateTime      // Data de vencimento
  paymentDate       DateTime?     // Data do pagamento efetivo
  description       String?       // "Mensalidade Janeiro/2025"
  asaasPaymentId    String?       @unique
  asaasInvoiceUrl   String?       // URL do boleto/PIX
  status            PaymentStatus @default(PENDING)
  markedAsPaidBy    String?       // ID do admin
  markedAsPaidAt    DateTime?

  createdAt         DateTime      @default(now())
  updatedAt         DateTime      @updatedAt
  
  @@index([memberId, dueDate])
  @@map("payments")

  member            Member        @relation(fields: [memberId], references: [id], onDelete: Cascade)
}

enum PaymentStatus {
  PENDING       // Aguardando pagamento
  CONFIRMED     // Pago e confirmado
  OVERDUE       // Vencido
  REFUNDED      // Estornado
  MANUAL        // Marcado como pago manualmente
  CANCELLED     // Cancelado
}

// ============================================================================
// WEBHOOKS
// ============================================================================

model WebhookLog {
  id          String   @id @default(uuid())
  event       String   // "PAYMENT_CONFIRMED", "PAYMENT_OVERDUE", etc
  payload     Json     // Payload completo do Asaas
  processed   Boolean  @default(false)
  error       String?
  createdAt   DateTime @default(now())
  
  @@map("webhook_logs")
}

// ============================================================================
// HISTÓRICO
// ============================================================================







// ============================================================================
// USUÁRIOS (Admin)
// ============================================================================

model User {
  id        String   @id @default(uuid())
  email     String   @unique
  password  String   // Hash bcrypt
  name      String
  role      Role     @default(ADMIN)
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("users")
}

enum Role {
  ADMIN
  MANAGER
  TRAINER
}





// src/middlewares/tenant.middleware.ts

export const tenantMiddleware = async (req, res, next) => {
  // Pega tenant do token JWT ou subdomínio
  const tenantId = req.user?.tenantId || req.headers['x-tenant-id'];
  
  if (!tenantId) {
    return res.status(401).json({ error: 'Tenant não identificado' });
  }
  
  // Injeta tenant em todas as queries do Prisma
  req.prisma = prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          args.where = { ...args.where, tenantId };
          return query(args);
        }
      }
    }
  });
  
  next();
};
