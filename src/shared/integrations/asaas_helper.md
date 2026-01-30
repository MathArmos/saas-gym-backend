Criar novo cliente
post
https://api-sandbox.asaas.com/v3/customers


Para que seja possível criar uma cobrança, antes é necessário criar o cliente ao qual ela irá pertencer. Você deve utilizar o ID retornado nesta requisição na criação da cobrança.

Caso você envie o postalCode do cliente, não é necessário enviar os atributos city, province e address, pois o Asaas preencherá estas informações automaticamente com base no CEP que você informou. Nestes casos basta enviar somente postalCode e addressNumber.

No campo city é retornado um identificador. Caso você queira obter o nome e demais informações da cidade você deve fazer a seguinte requisição utilizando esse identificador:
GET https://api.asaas.com/v3/cities/{city_id}






Body Params

name
string
required
Nome do cliente

cpfCnpj
string
required
CPF ou CNPJ do cliente

email
string
Email do cliente

phone
string
Fone fixo

mobilePhone
string
Fone celular

address
string
Logradouro

addressNumber
string
Número do endereço

complement
string
Complemento do endereço (máx. 255 caracteres)

province
string
Bairro

postalCode
string
CEP do endereço

externalReference
string
Identificador do cliente no seu sistema

notificationDisabled
boolean
true para desabilitar o envio de notificações de cobrança


false
additionalEmails
string
Emails adicionais para envio de notificações de cobrança separados por ","

municipalInscription
string
Inscrição municipal do cliente

stateInscription
string
Inscrição estadual do cliente

observations
string
Observações adicionais

groupName
string
Nome do grupo ao qual o cliente pertence

company
string
Empresa

foreignCustomer
boolean
informe true caso seja pagador estrangeiro

false


//=======================
    CRIA ASSINATURA RECORRENTE 
//=======================


Criando uma assinatura
Para criar uma assinatura, basta chamar o endpoint de assinaturas.

POST /v3/subscriptions
Confira a referência completa deste endpoint

JSON

{
  "customer": "cus_0T1mdomVMi39",
  "billingType": "BOLETO",
  "nextDueDate": "2023-10-15",
  "value": 19.9,
  "cycle": "MONTHLY",
  "description": "Assinatura Plano Pró",
}
O campo nextDueDate define quando será feita a primeira cobrança da assinatura, que irá seguir o ciclo conforme configurado. Os ciclos disponíveis são:

WEEKLY - Semanal
BIWEEKLY - Quinzenal (2 semanas)
MONTHLY - Mensal
QUARTERLY - Trimestral
SEMIANNUALLY - Semestral
YEARLY - Anual
A assinatura funciona como um agendador de criação de cobranças. No exemplo acima, uma nova cobrança do tipo boleto será criada mensalmente e enviada ao seu cliente, conforme configurações de notificação.

Depois de criada, você terá em mãos o ID da assinatura que segue um padrão semelhante a este: sub_VXJBYgP2u0eO.

Verificando se uma assinatura foi paga
Para saber se uma assinatura foi paga, você deve acompanhar o webhook para cobranças. Quando uma nova cobrança é criada referente a sua assinatura, você receberá um evento PAYMENT_CREATED e o campo subscription conterá o ID da sua assinatura.

Assim que a cobrança relacionada a assinatura, você receberá o evento PAYMENT_RECEIVED em caso de pagamento por boleto, como no exemplo.

Você também poderá verificar as cobranças criadas de uma assinatura através do endpoint:

GET /v3/subscriptions/{id}/payments
Confira a referência completa deste endpoit

Editar assinatura
É possível alterar todas as informações de uma assinatura do tipo BOLETO ou PIX.

POST /v3/subscriptions/{id}
Veja a referência completa deste endpoint.

Ao atualizar o valor da assinatura ou forma de pagamento somente serão afetadas mensalidade futuras. Para atualizar as mensalidades já criadas mas não pagas com a nova forma de pagamento e/ou novo valor, é necessário passar o parâmetro updatePendingPayments: true.



//=============
CRIANDO ASSINATURA RECORRENTE NO CARTÃO DE CRÉDITO
//=============

NOVA INFORMAÇÃO:

remoteIp: string, required
IP de onde o cliente está fazendo a compra. Não deve ser informado o IP do seu servidor.



Criando assinatura com cartão de crédito
Assim como na cobrança, os dados do cartão e do portador podem ser enviados na requisição de criação da assinatura para que o pagamento já seja processado. A diferença é que no caso da cobrança o cartão do cliente é cobrado no momento da criação da mesma, já no caso da assinatura, o cartão será validado no momento da criação, porém a cobrança será feita somente no vencimento da primeira mensalidade. É importante ressaltar que a validação feita no momento a criação não garante que cobrança ocorrerá com sucesso no vencimento, pois neste meio-tempo o cartão pode ter sido cancelado, expirado, não ter limite, entre outros.

Para tal, ao executar a requisição de criação da assinatura, basta enviar os dados do cartão de crédito juntamente com os dados do titular através dos objetos creditCard e creditCardHolderInfo. Se a transação for autorizada a assinatura será criada e a API retornará HTTP 200. Caso contrário a assinatura não será persistida e será retornado HTTP 400.

📘
Dica!
Caso você queira criar uma assinatura que a primeira cobrança será cobrada no ato da criação, informe o nextDueDate como a data atual.

Uma vez criada a assinatura com cartão de crédito, a cobrança será feita mensalmente (ou outra periodicidade definida) no cartão do cliente até que ele se torne inválido ou você remova a assinatura.

🚧
Atenção
Caso você opte por capturar na interface do seu sistema os dados do cartão do cliente, é obrigatório o uso de SSL (HTTPS), caso contrário sua conta pode ser bloqueada para transações via cartão de crédito.
Para se evitar timeouts e decorrentemente duplicidades na captura, recomendamos a configuração de um timeout mínimo de 60 segundos para este request.
POST /v3/subscriptions
Confira a referência completa deste endpoint

JSON

{
  "customer": "cus_0T1mdomVMi39",
  "billingType": "CREDIT_CARD",
  "nextDueDate": "2023-10-15",
  "value": 19.9,
  "cycle": "MONTHLY",
  "description": "Assinatura Plano Pró",
  "creditCard": {
    "holderName": "marcelo h almeida",
    "number": "5162306219378829",
    "expiryMonth": "05",
    "expiryYear": "2021",
    "ccv": "318"
  },
  "creditCardHolderInfo": {
    "name": "Marcelo Henrique Almeida",
    "email": "marcelo.almeida@gmail.com",
    "cpfCnpj": "24971563792",
    "postalCode": "89223-005",
    "addressNumber": "277",
    "addressComplement": null,
    "phone": "4738010919",
    "mobilePhone": "47998781877"
  },
}
Como alterar a data de vencimento ou o valor?
Para conseguir alterar o valor ou vencimento de uma assinatura, você precisa obrigatoriamente ter a tokenização ativa em sua conta.

Essa funcionalidade permite você cobrar de seus clientes recorrentemente sem a necessidade deles informarem todos os dados de cartão de crédito novamente. Tudo isso de forma segura por meio de um token.

🚧
Atenção
A funcionalidade de tokenização está previamente habilitada em Sandbox e você já pode testá-la. Para uso em produção, é necessário solicitar a habilitação da funcionalidade ao seu gerente de contas. A habilitação da funcionalidade está sujeita a análise prévia, podendo ser aprovada ou negada de acordo com os riscos da operação.
O token é armazenado por cliente, não podendo ser utilizado em transações de outros clientes.
Para editar a assinatura você não precisa informar o token, mas precisa que ele esteja ativado em sua conta.

POST /v3/subscriptions/{id}
Veja a referência completa deste endpoint.

Além disso, ao atualizar o valor da assinatura ou forma de pagamento somente serão afetadas mensalidade futuras. Para atualizar as mensalidades já criadas mas não pagas com a nova forma de pagamento e/ou novo valor, é necessário passar o parâmetro updatePendingPayments: true.

Como alterar o cartão de crédito de uma assinatura?
Você pode atualizar o cartão de crédito de uma assinatura sem realizar uma cobrança imediata! Essa é a maneira recomendada para atualizar os dados do cartão em uma assinatura recorrente.

Atualizar sem cobrança imediata:

PUT /v3/subscriptions/{id}/creditCard
Veja a referência completa deste endpoint.

JSON

{
  "creditCard": {
    "holderName": "John Doe",
    "number": "1234567890123456",
    "expiryMonth": "4",
    "expiryYear": "2025",
    "ccv": "123"
  },
  "creditCardHolderInfo": {
    "name": "John Doe",
    "email": "john.doe@asaas.com",
    "cpfCnpj": "12345678901",
    "postalCode": "12345678",
    "addressNumber": "123",
    "addressComplement": null,
    "phone": null,
    "mobilePhone": null
  },
  "creditCardToken": "a75a1d98-c52d-4a6b-a413-71e00b193c99",
  "remoteIp": "116.213.42.532"
}
Como poderia fazer upgrade de um plano de assinatura?
Pode acontecer de você ter um cliente que fez uma assinatura mensal, mas no meio do período quer mudar o plano para um superior, mais caro, por exemplo ou migrar para o plano anual. Se você tiver a tokenização ativa na sua conta, poderá alterar o valor da assinatura e/ou data, caso contrário, o recomendado é remover a assinatura atual e criar uma nova em seguida.

Caso o seu cliente tenha valores proporcionais para acertar, recomendamos verificar as cobranças em aberto, calcular qual seria o valor extra, gerar uma nova cobrança do valor poporcional e depois editar sua assinatura para os novos valores e/ou data.




//=======================
  TRATAMENTO DE ERROS
//===========================

A documentação oficial do Asaas detalha o tratamento de erros para a criação de Customers (clientes) e Subscriptions (assinaturas) através de códigos HTTP padrão e mensagens de erro descritivas no corpo da resposta.

Abaixo estão os principais pontos sobre como tratar esses erros:

1. Formato de Resposta de Erro
Quando uma requisição falha (geralmente com status 400 Bad Request), o Asaas retorna um objeto JSON contendo um array de erros. É essencial tratar esse array, pois uma única requisição pode conter múltiplos problemas de validação.

JSON
{
  "errors": [
    {
      "code": "invalid_cpfCnpj",
      "description": "O CPF/CNPJ informado é inválido."
    }
  ]
}
2. Criação de Customer (Clientes)
Os erros mais comuns ao criar um cliente incluem:

400 Bad Request: Dados obrigatórios ausentes ou formatos inválidos (ex: cpfCnpj incorreto, e-mail malformado).

Duplicidade: Por padrão, o Asaas permite a criação de clientes duplicados. A documentação recomenda que você implemente uma verificação prévia (Listar Clientes) ou armazene o ID retornado para evitar novos cadastros do mesmo pagador.

Endereço: Se você enviar o postalCode (CEP), o Asaas tenta preencher cidade e endereço automaticamente. Erros podem ocorrer se o CEP for inexistente.

3. Criação de Subscription (Assinaturas)
Para assinaturas, os erros costumam estar ligados à lógica de cobrança e métodos de pagamento:

400 Bad Request: * nextDueDate: A data do primeiro vencimento deve ser futura.

value: O valor da assinatura deve respeitar o mínimo permitido.

cycle: Ciclo de faturamento inválido (ex: deve ser WEEKLY, MONTHLY, YEARLY, etc.).

Cartão de Crédito: Se o método for cartão, a falha pode ocorrer na autorização do cartão. Se a assinatura for criada sem os dados do cartão (para o cliente preencher depois), a primeira cobrança só é gerada quando os dados são inseridos.

updatePendingPayments: Ao editar uma assinatura, se você mudar o valor e quiser aplicar às parcelas já geradas mas não pagas, deve passar o parâmetro updatePendingPayments: true, caso contrário, o erro pode ser lógico (o valor não altera onde você esperava).

4. Códigos de Status Globais
401 Unauthorized: Chave de API inválida ou expirada. Verifique se está usando a chave de Sandbox no ambiente de testes e a de Produção no ambiente real.

403 Forbidden: Tentativa de uso de recurso não habilitado na conta ou restrição de IP (whitelist).

404 Not Found: Recurso não encontrado (ex: tentar criar uma assinatura para um customer que não existe).

429 Too Many Requests: Limite de requisições por segundo excedido (Rate Limit).

Para garantir uma integração resiliente, a documentação recomenda sempre registrar os logs das respostas de erro (especialmente o campo description) para facilitar o suporte técnico ou a correção automática pelo seu sistema.