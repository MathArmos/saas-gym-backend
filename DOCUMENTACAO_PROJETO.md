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

## Próximas Tarefas
- [ ] Tarefa 2: Criar model Tenant no Prisma
- [ ] Tarefa 3: Criar model Admin no Prisma
- [ ] Tarefa 4: Criar model User no Prisma
- [ ] Tarefa 5: Criar model PaymentPlan no Prisma
