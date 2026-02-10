import { string, object, number, InferType } from 'yup';

export const CreatePlanSchema = object({
    tenantId: string().uuid('ID do tenant invalido').required('Tenant ID e obrigatorio'),
    name: string()
        .transform((value) => value?.trim())
        .min(2, 'Nome deve ter no minimo 2 caracteres')
        .required('Nome e obrigatorio'),
    description: string()
        .transform((value) => value?.trim())
        .optional(),
    priceCents: number().positive('Valor deve ser positivo').integer('Valor deve ser inteiro').required('Valor e obrigatorio'),
    interval: string().oneOf(['MONTHLY', 'QUARTERLY', 'SEMIANNUALLY', 'YEARLY'], 'Intervalo invalido').required('Intervalo e obrigatorio'),
    trialDays: number().min(0, 'Dias de teste nao pode ser negativo').integer('Dias de teste deve ser inteiro').optional(),
    modalityId: string().uuid('ID da modalidade invalido').required('Modalidade e obrigatoria')
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export const UpdatePlanSchema = object({
    name: string()
        .transform((value) => value?.trim())
        .min(2, 'Nome deve ter no minimo 2 caracteres')
        .optional(),
    description: string()
        .transform((value) => value?.trim())
        .optional(),
    priceCents: number().positive('Valor deve ser positivo').integer('Valor deve ser inteiro').optional(),
    interval: string().oneOf(['MONTHLY', 'QUARTERLY', 'SEMIANNUALLY', 'YEARLY'], 'Intervalo invalido').optional(),
    trialDays: number().min(0, 'Dias de teste nao pode ser negativo').integer('Dias de teste deve ser inteiro').optional(),
    modalityId: string().uuid('ID da modalidade invalido').optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export type ICreatePlan = InferType<typeof CreatePlanSchema>;
export type IUpdatePlan = InferType<typeof UpdatePlanSchema>;
