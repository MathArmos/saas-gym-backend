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

## [] Tarefa 2: Criar model Tenant
- Criar model no schema.prisma com campos: id, adress_id, cnpj,
name, email, phone, slug, asaasApiKey, isActive, createdAt,
updateAt
- Usar @@map("tenants") para mapear nome da tabela
- Executar migration
- Criar instância única do PrismaClient em src/lib/prisma.ts 
- Fazer commit da migration

## [] Tarefa 2: Criar model Admin
- Criar model no schema.prisma com campos: id, tenantId, email,
password, name, phone, role, isActive, createdAt, updateAt
- Fazer relação com Tenant através de tenantId
- Usar @@map("admins") para mapear nome da tabela
- Executar migration
- Fazer commit de migration

## [] Tarefa 3: Criar model User
- Criar model no schema.prisma com campos: id, tenantId, email,
password, name, phone, role, isActive, createdAt, updateAt
- Fazer relação com Tenant através de tenantId
- Usar @@map("users") para mapear nome da tabela
- Executar migration
- Fazer commit da migration

## [] Tarefa 4: Criar model PaymentPlan
- Criar model no schema.prisma com campos: id, name, priceCents,
paymentMethods, features, isActive, createdAt, updateAt..
- Fazer relação com ContractedPlan exemplo > contractedPlans ContractedPlan[]
- Usar @@map("contractedPlan") para mapear nome da tabela
- Executar migration
- Fazer commit da migration



---




## [] Tarefas Concluídas

## Tarefa 1: Configurar Prisma ORM











