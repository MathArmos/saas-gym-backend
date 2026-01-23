Com base no asaas_helper.md e seguindo as diretrizes de instructions.md, apresento o plano para o tratamento de erros da Asaas:

Plano para Implementação de Tratamento de Erros da Asaas

Objetivo: Aumentar a robustez da aplicação implementando um tratamento de erros estruturado para as interações com a API da Asaas, respeitando os princípios arquiteturais (desacoplamento, padrão CSMR, factories) e as diretrizes de instructions.md.

Princípio Arquitetural: Manter a interface genérica IPaymentGateway. O tratamento de erros específico da Asaas ocorrerá na camada de integração (src/shared/integrations/asaas), traduzindo erros brutos da Asaas em erros customizados genéricos que os serviços possam consumir.

Etapas Detalhadas:

Fase 1: Definição de Erros Genéricos do Gateway de Pagamento

Criação de Arquivo de Erros:
Localização: src/shared/integrations/errors/PaymentGatewayErrors.ts (ou similar, mantendo-o genérico e reutilizável).
Conteúdo: Definir classes de erro customizadas que representem problemas comuns de gateway de pagamento. Essas classes estenderão um PaymentGatewayError base e encapsularão detalhes relevantes (ex: code, description, originalError).
PaymentGatewayError (classe base para todos os erros genéricos de gateway)
PaymentGatewayNotFoundError (para cenários 404 Not Found, ex:cliente/assinatura não encontrado)
PaymentGatewayBadRequestError (para 400 Bad Request, validações, etc.,pode incluir detalhes/códigos de erro específicos do gateway)
PaymentGatewayUnauthorizedError (para 401/403, problemas de chave API)
PaymentGatewayRateLimitError (para 429)
PaymentGatewayUnknownError (para erros inesperados)


Fase 2: Implementação da Tradução de Erros Específicos da Asaas

Modificar AsaasClient.ts:

Propósito: Esta é a camada mais baixa de interação com a Asaas. Será responsável por fazer requisições HTTP e capturar erros brutos do Axios/Fetch e respostas de erro da API Asaas.
Alterações:
Envolver as chamadas à API em blocos try-catch.
Analisar as respostas de erro da Asaas (JSON { "errors": [...] }).
Com base nos códigos de status HTTP e no code/description de erro da Asaas, mapear e lançar o PaymentGatewayError genérico apropriado (ex: se Asaas retornar 404, lançar PaymentGatewayNotFoundError).
Logar a resposta de erro completa da Asaas para depuração, conforme recomendado em asaas_helper.md.
Os erros genéricos relançados encapsularão os detalhes do erro original da Asaas, se útil.
Revisar AsaasPaymentGateway.ts, AsaasCustomerService.ts, AsaasSubscriptionService.ts:

Propósito: Estes serviços implementam as interfaces genéricas (ICustomerGateway, ISubscriptionGateway) utilizando AsaasClient. Eles devem agora capturar os tipos genéricos de PaymentGatewayError lançados por AsaasClient.
Alterações: Garantir que qualquer lógica específica nesses arquivos (se realizarem verificações de erro adicionais) também lance o PaymentGatewayError genérico apropriado. Na maioria dos casos, eles devem apenas propagar os erros do AsaasClient.

Fase 3: Refinar o Tratamento de Erros na Camada de Serviço (ex: SaasSubscriptionService.ts)

Atualizar SaasSubscriptionService.ts:
Propósito: Consumir os erros genéricos do gateway de pagamento.
Alterações:
Modificar o bloco try-catch em updateSubscription (e outros métodos que interagem com _subscriptionGateway).
Em vez de verificar error.message.includes('not found'), capturar PaymentGatewayNotFoundError especificamente.
Tratar outros tipos de PaymentGatewayError genéricos conforme necessário, fornecendo mensagens de erro apropriadas ou lógica de fallback.
Traduzir esses erros genéricos de gateway de pagamento em erros específicos do nível da aplicação (Error('Assinatura não encontrada') ou erros de domínio customizados) antes de lançá-los para o controller.

Fase 4: Estratégia de Testes

Testes de Unidade/Integração para a Camada de Integração Asaas:
Adicionar testes em src/shared/integrations/asaas/__tests__/ (se não existirem) para verificar se AsaasClient traduz corretamente várias respostas de erro da API Asaas para os novos tipos PaymentGatewayError genéricos.
Garantir que AsaasPaymentGateway propaga esses erros corretamente.
Testes de Integração para Serviços:
Atualizar testes existentes (ou criar novos, especialmente para SaasSubscriptionService) para verificar se os serviços (como SaasSubscriptionService) tratam corretamente os tipos PaymentGatewayError (ex: mockando _subscriptionGateway para lançar esses erros específicos).
