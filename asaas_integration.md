O sistema da academia será um Saas, após a academia realizar o pagamento e cadastro, começará a cadastrar os alunos no sistema Academia Exemplo.

São esses os seguintes dados para criar o aluno, receber o costumer, salvar no db e criar assinatura ou pagamento único no Asaas.



// ============================================================================
// 1. FRONTEND ENVIA DADOS
// ============================================================================

POST /api/members
{
  "name": "João da Silva",
  "cpf": "000.000.000-00",
  "birthDate": "1990-05-01",
  "gender": "masculino",
  "address": "Rua X, nº Y",
  "phone": "(11) 99999-9999",
  "email": "joao@email.com",
  "planId": "uuid-plano-mensal-musculacao",
  "paymentMethod": "pix"
}

// ============================================================================
// 2. BACKEND PROCESSA (members.service.ts)
// ============================================================================

async createMember(data) {
  // 2.1 - Validar dados (Zod)
  const validated = memberSchema.parse(data);
  
  // 2.2 - Buscar plano no banco
  const plan = await prisma.plan.findUnique({
    where: { id: data.planId },
    include: { modality: true }
  });
  
  if (!plan || !plan.isActive) {
    throw new Error('Plano inválido ou inativo');
  }
  
  // 2.3 - Criar customer no Asaas
  const asaasCustomer = await asaasService.createCustomer({
    name: data.name,
    cpfCnpj: data.cpf.replace(/\D/g, ''), // Remove pontos e traços
    email: data.email,
    phone: data.phone.replace(/\D/g, ''),
    mobilePhone: data.phone.replace(/\D/g, '')
  });
  
  // 2.4 - Determinar tipo de cobrança
  const isRecurrent = ['MONTHLY', 'QUARTERLY'].includes(plan.interval);
  
  let asaasSubscriptionId = null;
  let firstPaymentId = null;
  
  if (isRecurrent) {
    // 2.5a - Criar ASSINATURA no Asaas (cobrança recorrente)
    const subscription = await asaasService.createSubscription({
      customer: asaasCustomer.id,
      billingType: mapPaymentMethod(data.paymentMethod), // PIX, CREDIT_CARD
      value: plan.priceCents / 100, // Converte centavos para reais
      cycle: plan.interval, // MONTHLY, QUARTERLY
      nextDueDate: calculateNextDueDate(plan.trialDays), // Hoje + trial
      description: `${plan.name} - ${plan.modality.name}`
    });
    
    asaasSubscriptionId = subscription.id;
    firstPaymentId = subscription.payments[0].id; // Primeira cobrança
    
  } else {
    // 2.5b - Criar COBRANÇA ÚNICA no Asaas (pagamento único)
    const payment = await asaasService.createPayment({
      customer: asaasCustomer.id,
      billingType: mapPaymentMethod(data.paymentMethod),
      value: plan.priceCents / 100,
      dueDate: calculateNextDueDate(plan.trialDays),
      description: `${plan.name} - ${plan.modality.name}`
    });
    
    firstPaymentId = payment.id;
  }
  
  // 2.6 - Salvar membro no banco (TRANSAÇÃO)
  const member = await prisma.$transaction(async (tx) => {
    // Criar membro
    const newMember = await tx.member.create({
      data: {
        name: data.name,
        cpf: data.cpf,
        birthDate: new Date(data.birthDate),
        gender: data.gender,
        address: data.address,
        phone: data.phone,
        email: data.email,
        planId: plan.id,
        paymentMethod: data.paymentMethod.toUpperCase(),
        enrollmentDate: new Date(),
        status: plan.trialDays > 0 ? 'ACTIVE' : 'PENDING', // Se tem trial, já ativa
        membershipStartsAt: plan.trialDays > 0 ? new Date() : null,
        membershipExpiresAt: plan.trialDays > 0 
          ? calculateExpirationDate(plan.interval, plan.trialDays) 
          : null,
        asaasCustomerId: asaasCustomer.id,
        asaasSubscriptionId: asaasSubscriptionId
      }
    });
    
    // Criar primeiro pagamento
    await tx.payment.create({
      data: {
        memberId: newMember.id,
        amountCents: plan.priceCents,
        dueDate: calculateNextDueDate(plan.trialDays),
        description: `Primeira cobrança - ${plan.name}`,
        asaasPaymentId: firstPaymentId,
        status: plan.trialDays > 0 ? 'PENDING' : 'PENDING'
      }
    });
    
    return newMember;
  });
  
  // 2.7 - Retornar resposta
  return {
    success: true,
    member: {
      id: member.id,
      name: member.name,
      status: member.status,
      plan: plan.name,
      modality: plan.modality.name
    },
    message: plan.trialDays > 0 
      ? `Membro cadastrado! ${plan.trialDays} dias de teste grátis.`
      : 'Membro cadastrado! Aguardando confirmação de pagamento.'
  };
}

// ============================================================================
// 3. ASAAS PROCESSA PAGAMENTO
// ============================================================================

// Cliente paga via PIX/Cartão
// Asaas valida e confirma pagamento

// ============================================================================
// 4. ASAAS ENVIA WEBHOOK
// ============================================================================

POST /api/webhooks/asaas
{
  "event": "PAYMENT_CONFIRMED",
  "payment": {
    "id": "pay_abc123",
    "customer": "cus_xyz789",
    "value": 99.90,
    "netValue": 97.90,
    "status": "CONFIRMED",
    "billingType": "PIX",
    "confirmedDate": "2025-01-20T10:30:00Z"
  }
}

// ============================================================================
// 5. BACKEND PROCESSA WEBHOOK (webhooks.service.ts)
// ============================================================================

async handlePaymentConfirmed(webhookData) {
  // 5.1 - Salvar log do webhook
  await prisma.webhookLog.create({
    data: {
      event: 'PAYMENT_CONFIRMED',
      payload: webhookData,
      processed: false
    }
  });
  
  try {
    // 5.2 - Buscar pagamento no banco
    const payment = await prisma.payment.findUnique({
      where: { asaasPaymentId: webhookData.payment.id },
      include: { 
        member: { 
          include: { plan: true } 
        } 
      }
    });
    
    if (!payment) {
      throw new Error('Pagamento não encontrado');
    }
    
    // 5.3 - Atualizar pagamento
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'CONFIRMED',
        paymentDate: new Date(webhookData.payment.confirmedDate)
      }
    });
    
    // 5.4 - Atualizar membro (se for primeiro pagamento)
    if (payment.member.status === 'PENDING') {
      const plan = payment.member.plan;
      const now = new Date();
      
      await prisma.member.update({
        where: { id: payment.member.id },
        data: {
          status: 'ACTIVE',
          membershipStartsAt: now,
          membershipExpiresAt: calculateExpirationDate(plan.interval, 0)
        }
      });
      
      // 5.5 - Enviar email/notificação (opcional)
      // await emailService.sendWelcome(payment.member.email);
    }
    
    // 5.6 - Marcar webhook como processado
    await prisma.webhookLog.updateMany({
      where: { 
        payload: { path: ['payment', 'id'], equals: webhookData.payment.id }
      },
      data: { processed: true }
    });
    
    return { success: true };
    
  } catch (error) {
    // Salvar erro no log
    await prisma.webhookLog.updateMany({
      where: { 
        payload: { path: ['payment', 'id'], equals: webhookData.payment.id }
      },
      data: { 
        processed: false,
        error: error.message 
      }
    });
    
    throw error;
  }
}

// ============================================================================
// FUNÇÕES AUXILIARES
// ============================================================================

function mapPaymentMethod(method: string): string {
  const map = {
    'pix': 'PIX',
    'credit_card': 'CREDIT_CARD',
    'debit_account': 'UNDEFINED' // Asaas não tem débito direto
  };
  return map[method] || 'PIX';
}

function calculateNextDueDate(trialDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + trialDays);
  return date.toISOString().split('T')[0]; // YYYY-MM-DD
}

function calculateExpirationDate(interval: string, trialDays: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + trialDays);
  
  switch (interval) {
    case 'MONTHLY':
      date.setMonth(date.getMonth() + 1);
      break;
    case 'QUARTERLY':
      date.setMonth(date.getMonth() + 3);
      break;
    case 'SEMIANNUALLY':
      date.setMonth(date.getMonth() + 6);
      break;
    case 'YEARLY':
      date.setFullYear(date.getFullYear() + 1);
      break;
  }
  
  return date;
}
