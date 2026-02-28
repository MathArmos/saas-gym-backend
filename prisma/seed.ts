/**
 * Seed script: simula dados reais de membro + pagamentos para testar o front-end.
 *
 * Cria:
 *   - 1 SaasAdmin  (SUPER_ADMIN)
 *   - 1 Tenant     (Academia Exemplo)
 *   - 1 Modality   (Musculação)
 *   - 2 Plans      (Mensal R$150 | Trimestral R$390)
 *   - 4 Members    (statuses: ACTIVE, OVERDUE, PENDING, CANCELLED)
 *   - Payments     (CONFIRMED, OVERDUE, PENDING, MANUAL, CANCELLED)
 *
 * Uso:
 *   npx tsx prisma/seed.ts
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET!;
const SALT_ROUNDS = 10;

async function hash(password: string) {
    return bcrypt.hash(password, SALT_ROUNDS);
}

function generateJwt(payload: object) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

function daysFromNow(days: number): Date {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
}

function daysAgo(days: number): Date {
    return daysFromNow(-days);
}

async function main() {
    console.log('🌱 Iniciando seed...\n');

    // ─────────────────────────────────────────────────
    // 1. SaasAdmin
    // ─────────────────────────────────────────────────
    const adminPassword = await hash('Admin@123');
    const saasAdmin = await prisma.saasAdmin.upsert({
        where: { email: 'admin@academia.example' },
        update: {},
        create: {
            email: 'admin@academia.example',
            password: adminPassword,
            name: 'Admin Exemplo',
            role: 'SUPER_ADMIN',
            isActive: true,
        },
    });
    console.log('✅ SaasAdmin:', saasAdmin.email);

    // ─────────────────────────────────────────────────
    // 2. Tenant
    // ─────────────────────────────────────────────────
    const tenant = await prisma.tenant.upsert({
        where: { slug: 'academia-exemplo' },
        update: {},
        create: {
            cnpj: '12345678000199',
            name: 'Academia Exemplo',
            email: 'contato@academia.example',
            phone: '11999990000',
            slug: 'academia-exemplo',
            postalCode: '01310100',
            address: 'Av. Paulista',
            addressNumber: '1000',
            province: 'SP',
            city: 'São Paulo',
            status: 'ACTIVE',
        },
    });
    console.log('✅ Tenant:', tenant.name, '| id:', tenant.id);

    // ─────────────────────────────────────────────────
    // 3. Modality
    // ─────────────────────────────────────────────────
    const modality = await prisma.modality.upsert({
        where: { tenantId_name: { tenantId: tenant.id, name: 'Musculação' } },
        update: {},
        create: {
            tenantId: tenant.id,
            name: 'Musculação',
            isActive: true,
        },
    });
    console.log('✅ Modalidade:', modality.name);

    // ─────────────────────────────────────────────────
    // 4. Plans
    // ─────────────────────────────────────────────────
    const planMensal = await prisma.plan.upsert({
        where: { tenantId_name: { tenantId: tenant.id, name: 'Plano Mensal' } },
        update: {},
        create: {
            tenantId: tenant.id,
            modalityId: modality.id,
            name: 'Plano Mensal',
            description: 'Acesso ilimitado à musculação',
            priceCents: 15000,
            interval: 'MONTHLY',
            trialDays: 7,
            isActive: true,
        },
    });

    const planTrimestral = await prisma.plan.upsert({
        where: { tenantId_name: { tenantId: tenant.id, name: 'Plano Trimestral' } },
        update: {},
        create: {
            tenantId: tenant.id,
            modalityId: modality.id,
            name: 'Plano Trimestral',
            description: 'Acesso ilimitado + avaliação física',
            priceCents: 39000,
            interval: 'QUARTERLY',
            trialDays: 0,
            isActive: true,
        },
    });
    console.log('✅ Planos: Mensal (R$150) | Trimestral (R$390)');

    // ─────────────────────────────────────────────────
    // 5. Members
    // ─────────────────────────────────────────────────
    // Remove members with old invalid seed CPFs if they still exist
    const oldFakeCpfs = ['11111111111', '22222222222', '33333333333', '44444444444'];
    const oldMembers = await prisma.member.findMany({
        where: { tenantId: tenant.id, cpf: { in: oldFakeCpfs } },
        select: { id: true }
    });
    if (oldMembers.length > 0) {
        const oldMemberIds = oldMembers.map(m => m.id);
        await prisma.payment.deleteMany({ where: { memberId: { in: oldMemberIds } } });
        await prisma.member.deleteMany({ where: { id: { in: oldMemberIds } } });
    }

    const membersData = [
        {
            cpf: '52998224725',
            name: 'João Silva',
            email: 'joao.silva@email.com',
            phone: '11991111111',
            birthDate: '1990-03-15',
            gender: 'MALE' as const,
            paymentMethod: 'PIX' as const,
            planId: planMensal.id,
            status: 'ACTIVE' as const,
            membershipStartsAt: daysAgo(30),
            membershipExpiresAt: daysFromNow(30),
        },
        {
            cpf: '73482583790',
            name: 'Maria Oliveira',
            email: 'maria.oliveira@email.com',
            phone: '11992222222',
            birthDate: '1995-07-22',
            gender: 'FEMALE' as const,
            paymentMethod: 'BOLETO' as const,
            planId: planMensal.id,
            status: 'OVERDUE' as const,
            membershipStartsAt: daysAgo(60),
            membershipExpiresAt: daysAgo(5),
        },
        {
            cpf: '81947365282',
            name: 'Carlos Santos',
            email: 'carlos.santos@email.com',
            phone: '11993333333',
            birthDate: '1988-11-01',
            gender: 'MALE' as const,
            paymentMethod: 'CREDIT_CARD' as const,
            planId: planTrimestral.id,
            status: 'PENDING' as const,
            membershipStartsAt: null,
            membershipExpiresAt: null,
        },
        {
            cpf: '36104782922',
            name: 'Ana Ferreira',
            email: 'ana.ferreira@email.com',
            phone: '11994444444',
            birthDate: '2000-05-10',
            gender: 'FEMALE' as const,
            paymentMethod: 'PIX' as const,
            planId: planTrimestral.id,
            status: 'CANCELLED' as const,
            membershipStartsAt: daysAgo(90),
            membershipExpiresAt: daysAgo(1),
        },
    ];

    const members: any[] = [];
    for (const m of membersData) {
        const member = await prisma.member.upsert({
            where: { tenantId_cpf: { tenantId: tenant.id, cpf: m.cpf } },
            update: {},
            create: {
                tenantId: tenant.id,
                planId: m.planId,
                name: m.name,
                cpf: m.cpf,
                email: m.email,
                phone: m.phone,
                birthDate: m.birthDate,
                gender: m.gender,
                paymentMethod: m.paymentMethod,
                status: m.status,
                membershipStartsAt: m.membershipStartsAt,
                membershipExpiresAt: m.membershipExpiresAt,
            },
        });
        members.push(member);
        console.log(`✅ Membro: ${member.name} | status: ${member.status}`);
    }

    // ─────────────────────────────────────────────────
    // 6. Payments
    // ─────────────────────────────────────────────────
    const paymentsData = [
        // João Silva (ACTIVE) — histórico limpo
        {
            memberId: members[0].id,
            description: 'Mensalidade - Dezembro/2025',
            amountCents: 15000,
            dueDate: daysAgo(60),
            paymentDate: daysAgo(58),
            status: 'CONFIRMED' as const,
            idempotencyKey: 'seed-joao-dec-2025',
        },
        {
            memberId: members[0].id,
            description: 'Mensalidade - Janeiro/2026',
            amountCents: 15000,
            dueDate: daysAgo(30),
            paymentDate: daysAgo(29),
            status: 'CONFIRMED' as const,
            idempotencyKey: 'seed-joao-jan-2026',
        },
        {
            memberId: members[0].id,
            description: 'Mensalidade - Fevereiro/2026',
            amountCents: 15000,
            dueDate: daysFromNow(7),
            paymentDate: null,
            status: 'PENDING' as const,
            idempotencyKey: 'seed-joao-fev-2026',
        },

        // Maria Oliveira (OVERDUE) — em atraso
        {
            memberId: members[1].id,
            description: 'Mensalidade - Dezembro/2025',
            amountCents: 15000,
            dueDate: daysAgo(65),
            paymentDate: daysAgo(63),
            status: 'CONFIRMED' as const,
            idempotencyKey: 'seed-maria-dec-2025',
        },
        {
            memberId: members[1].id,
            description: 'Mensalidade - Janeiro/2026',
            amountCents: 15000,
            dueDate: daysAgo(35),
            paymentDate: null,
            status: 'OVERDUE' as const,
            idempotencyKey: 'seed-maria-jan-2026',
        },
        {
            memberId: members[1].id,
            description: 'Mensalidade - Fevereiro/2026',
            amountCents: 15000,
            dueDate: daysAgo(5),
            paymentDate: null,
            status: 'OVERDUE' as const,
            idempotencyKey: 'seed-maria-fev-2026',
        },

        // Carlos Santos (PENDING) — primeiro pagamento aguardando
        {
            memberId: members[2].id,
            description: 'Plano Trimestral - Fevereiro/2026',
            amountCents: 39000,
            dueDate: daysFromNow(3),
            paymentDate: null,
            status: 'PENDING' as const,
            idempotencyKey: 'seed-carlos-fev-2026',
        },

        // Ana Ferreira (CANCELLED) — histórico antes do cancelamento
        {
            memberId: members[3].id,
            description: 'Plano Trimestral - Novembro/2025',
            amountCents: 39000,
            dueDate: daysAgo(92),
            paymentDate: daysAgo(90),
            status: 'MANUAL' as const,
            idempotencyKey: 'seed-ana-nov-2025',
        },
        {
            memberId: members[3].id,
            description: 'Plano Trimestral - Fevereiro/2026 (cancelado)',
            amountCents: 39000,
            dueDate: daysAgo(2),
            paymentDate: null,
            status: 'CANCELLED' as const,
            idempotencyKey: 'seed-ana-fev-2026',
        },
    ];

    for (const p of paymentsData) {
        await prisma.payment.upsert({
            where: { idempotencyKey: p.idempotencyKey },
            update: {},
            create: {
                tenantId: tenant.id,
                memberId: p.memberId,
                description: p.description,
                amountCents: p.amountCents,
                dueDate: p.dueDate,
                paymentDate: p.paymentDate,
                status: p.status,
                idempotencyKey: p.idempotencyKey,
            },
        });
        console.log(`  💳 ${p.description} | ${p.status}`);
    }

    // ─────────────────────────────────────────────────
    // 7. Output
    // ─────────────────────────────────────────────────
    const token = generateJwt({
        sub: saasAdmin.id,
        email: saasAdmin.email,
        role: saasAdmin.role,
        userType: 'saas_admin',
    });

    console.log('\n' + '='.repeat(60));
    console.log('DADOS PARA O FRONT-END');
    console.log('='.repeat(60));
    console.log(`\nTenant ID   : ${tenant.id}`);
    console.log(`\nMembros:`);
    console.log(`  João  (ACTIVE)    : ${members[0].id}`);
    console.log(`  Maria (OVERDUE)   : ${members[1].id}`);
    console.log(`  Carlos (PENDING)  : ${members[2].id}`);
    console.log(`  Ana   (CANCELLED) : ${members[3].id}`);
    console.log(`\nLogin : admin@academia.example | senha: Admin@123`);
    console.log(`\nJWT (24h):\n${token}`);
    console.log(`\nExemplos de chamada:`);
    console.log(`  GET /api/tenant/members?tenantId=${tenant.id}`);
    console.log(`  GET /api/tenant/payments?tenantId=${tenant.id}`);
    console.log(`  GET /api/tenant/payments/member/${members[0].id}?tenantId=${tenant.id}`);
    console.log('='.repeat(60) + '\n');
}

main()
    .catch((e) => {
        console.error('Erro no seed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
