import { string, object, number, InferType } from 'yup';

export const CreateTenantGoalSchema = object({
    tenantId: string().uuid('ID do tenant invalido').required('Tenant ID e obrigatorio'),
    year: number()
        .integer('Ano deve ser um numero inteiro')
        .min(2020, 'Ano deve ser maior ou igual a 2020')
        .max(2100, 'Ano deve ser menor ou igual a 2100')
        .required('Ano e obrigatorio'),
    month: number()
        .integer('Mes deve ser um numero inteiro')
        .min(1, 'Mes deve estar entre 1 e 12')
        .max(12, 'Mes deve estar entre 1 e 12')
        .required('Mes e obrigatorio'),
    revenueCents: number()
        .integer('Meta de receita deve ser um numero inteiro')
        .positive('Meta de receita deve ser maior que zero')
        .required('Meta de receita e obrigatoria'),
    membersCount: number()
        .integer('Meta de membros deve ser um numero inteiro')
        .min(0, 'Meta de membros deve ser maior ou igual a zero')
        .optional()
}).strict();

export const UpdateTenantGoalSchema = object({
    revenueCents: number()
        .integer('Meta de receita deve ser um numero inteiro')
        .positive('Meta de receita deve ser maior que zero')
        .optional(),
    membersCount: number()
        .integer('Meta de membros deve ser um numero inteiro')
        .min(0, 'Meta de membros deve ser maior ou igual a zero')
        .nullable()
        .optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export type ICreateTenantGoal = InferType<typeof CreateTenantGoalSchema>;
export type IUpdateTenantGoal = InferType<typeof UpdateTenantGoalSchema>;
