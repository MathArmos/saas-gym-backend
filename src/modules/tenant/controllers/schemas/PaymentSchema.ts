import { string, object, number, InferType } from 'yup';

export const CreatePaymentSchema = object({
    tenantId: string().uuid('ID do tenant invalido').required('Tenant ID e obrigatorio'),
    memberId: string().uuid('ID do membro invalido').required('Member ID e obrigatorio'),
    amountCents: number()
        .integer('Valor deve ser um numero inteiro')
        .positive('Valor deve ser maior que zero')
        .required('Valor e obrigatorio'),
    dueDate: string()
        .matches(/^\d{4}-\d{2}-\d{2}$/, 'Data de vencimento deve estar no formato YYYY-MM-DD')
        .required('Data de vencimento e obrigatoria'),
    description: string().optional()
}).strict();

export const UpdatePaymentSchema = object({
    amountCents: number()
        .integer('Valor deve ser um numero inteiro')
        .positive('Valor deve ser maior que zero')
        .optional(),
    dueDate: string()
        .matches(/^\d{4}-\d{2}-\d{2}$/, 'Data de vencimento deve estar no formato YYYY-MM-DD')
        .optional(),
    description: string().optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export const MarkAsPaidSchema = object({
    markedAsPaidBy: string().uuid('ID do usuario invalido').required('ID do usuario e obrigatorio')
}).strict();

export type ICreatePayment = InferType<typeof CreatePaymentSchema>;
export type IUpdatePayment = InferType<typeof UpdatePaymentSchema>;
export type IMarkAsPaid = InferType<typeof MarkAsPaidSchema>;
