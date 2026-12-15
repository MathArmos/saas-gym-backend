# SaaS de gestão de academias — API

API de um SaaS multi-tenant para academias: alunos, planos, modalidades, pagamentos e metas, com cobranças, assinaturas e webhooks do Asaas em sandbox. O front-end está em [saas-gym](https://github.com/MathArmos/saas-gym).

> **Status:** o cliente desistiu no meio do projeto, e o sistema nunca foi usado. O Asaas funciona em sandbox, a integração com o Wellhub roda contra um gateway simulado e a ponte da catraca foi iniciada, mas nunca rodou no equipamento. Detalhes em [Status](#status).

## Contexto

Desenvolvi o sistema para uma academia, como projeto independente, entre 11/2025 e 03/2026. A academia precisava cadastrar alunos e planos, cobrar as mensalidades e saber quem estava em dia.

O sistema foi pensado como SaaS, com dois níveis:

- **Plataforma:** o administrador do SaaS cadastra as academias (tenants), os planos do SaaS e as assinaturas, cobradas pela conta da plataforma no Asaas.
- **Academia:** cada academia tem seus administradores, alunos, modalidades, planos, pagamentos e metas, e cobra os alunos pela própria conta no Asaas.

## Arquitetura

```mermaid
flowchart LR
    F[Front-end React] -->|REST com JWT| API[API Express]
    API --> DB[(PostgreSQL)]
    API -->|clientes, cobranças, assinaturas| AS[Asaas sandbox]
    AS -->|webhooks com token| API
    J[Jobs de conciliação] -->|consulta o que ficou pendente| AS
    API -.->|gateway simulado| WH[Wellhub]
    API -.->|SignalR| BR[Ponte C# da catraca]
    BR -.->|SDK do fabricante| CT[Catraca]
```

As linhas tracejadas são integrações não concluídas.

## Decisões técnicas

| Decisão | Motivo |
|---|---|
| Dois níveis de tenant: plataforma e academia | A plataforma cobra as academias; cada academia cobra os próprios alunos, com a própria chave do Asaas (`TenantGatewayConfig`). As rotas da academia passam por autenticação, checagem de papel e resolução do tenant antes de chegar ao service. |
| Gateway de pagamento atrás da interface `IPaymentGateway`, escolhido por uma fábrica | Os services dependem da interface. O Asaas é o gateway implementado, e os testes usam um adaptador simulado. |
| Webhooks do Asaas autenticados por token no header, com comparação em tempo constante | Só o Asaas consegue confirmar um pagamento, e a comparação em tempo constante não deixa o tempo de resposta revelar o token. |
| Idempotência | Os webhooks de assinatura ignoram eventos repetidos pelo ID do evento. Os de pagamento só atualizam o status, então um evento repetido não muda o resultado. A criação de cobranças e de assinaturas aceita uma chave de idempotência. |
| Conciliação automática com jobs agendados (`node-cron`) | Se um webhook se perder, os jobs consultam o Asaas: a cada 30 minutos, os pagamentos pendentes no gateway; a cada 2 horas, os alunos que ainda não foram sincronizados com o gateway. |
| Catraca atrás da interface `IAccessControlDevice`, com uma ponte em C# | O SDK do fabricante é uma biblioteca COM para Windows. A ponte em .NET 8 (`catraca-bridge/`) embrulha o SDK e expõe uma API HTTP e um hub SignalR para a API em Node.js. |
| Camadas controller → service → repository, com repositórios em memória | A regra de negócio fica no service. Os repositórios em memória deixam os testes rodarem sem banco; só a suíte do controle de acesso usa o PostgreSQL. |
| Segurança na borda | Validação com Yup, senhas com bcrypt, JWT com papéis, Helmet, CORS por lista de origens e rate limiting por tipo de rota. |

## Stack

Node.js, TypeScript, Express 5, PostgreSQL, Prisma, Yup, node-cron, Asaas (sandbox), Jest e Supertest. Ponte da catraca: C#, ASP.NET Core 8 e SignalR.

## Como rodar localmente

Pré-requisitos: Node.js e um PostgreSQL local. Para criar cobranças, uma conta de sandbox no Asaas.

```bash
npm install
cp .env.example .env         # DATABASE_URL, JWT_SECRET e, para cobrar, ASAAS_API_KEY e ASAAS_WEBHOOK_TOKEN
npx prisma migrate deploy
npx tsx prisma/seed.ts       # academia, planos, alunos e pagamentos fictícios
npm run dev                  # http://localhost:3000
```

O seed cria o administrador da plataforma `admin@academia.example` com a senha `Admin@123`, e a academia com o slug `academia-exemplo`.

## Testes

```bash
npm test                     # Jest em modo ESM
```

Os testes sobem a API com Supertest. Quase todos usam os repositórios em memória; só a suíte `AccessControl.integration` grava no PostgreSQL do `DATABASE_URL`. Resultados em 15/12/2026, com um PostgreSQL local e as migrations aplicadas:

- `npm test`: 45 suítes e 825 testes, todos passando. `npm run typecheck` e `npm run build` terminam sem erros.
- Sem banco, só a suíte `AccessControl.integration` falha (19 testes).
- Em algumas execuções, um teste HTTP aleatório falha com `socket hang up` ou com 404 e passa ao rodar de novo. O 404 aparece no macOS quando outro programa já escuta em `127.0.0.1` na porta que o Supertest escolheu.

O repositório não tem CI.

## Status

- Projeto independente, de 11/2025 a 03/2026, para uma academia. O cliente desistiu no meio do projeto, e o sistema nunca foi usado.
- **Asaas:** clientes, cobranças, assinaturas e webhooks funcionando em sandbox, com conciliação automática.
- **Wellhub (Gympass):** roda contra um gateway simulado e não foi concluída.
- **Catraca Tupã:** iniciei a ponte em C#, que nunca rodou no equipamento. O SDK do fabricante é proprietário e não está no repositório; quem tiver o SDK coloca as DLLs em `catraca-bridge/DLLs/`.
- **Limitações conhecidas:**
  - A chave do Asaas de cada academia fica no banco sem criptografia, apesar do comentário no schema. A API nunca devolve essa chave.
  - O rate limiter fica desligado quando `NODE_ENV` é `test` ou `development`.
  - O webhook do Wellhub valida a assinatura, mas não tem rate limit.
- A academia, as pessoas e os dados deste repositório são fictícios.
- Este repositório é uma cópia do repositório de trabalho, com o histórico filtrado: saíram os documentos internos e o SDK do fabricante da catraca, e o nome real da academia foi trocado.
- Usei o Claude Code no desenvolvimento; os commits feitos com ele têm o trailer `Co-Authored-By: Claude`.
