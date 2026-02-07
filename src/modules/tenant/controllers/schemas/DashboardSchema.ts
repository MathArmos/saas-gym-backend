import { string, object, number, InferType } from 'yup';

const periodRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const DashboardSummaryQuerySchema = object({
    tenantId: string().uuid('ID do tenant invalido').required('Tenant ID e obrigatorio'),
    year: number()
        .integer('Ano deve ser um numero inteiro')
        .min(2020, 'Ano deve ser maior ou igual a 2020')
        .max(2100, 'Ano deve ser menor ou igual a 2100')
        .optional()
        .transform((value) => (isNaN(value) ? undefined : value)),
    month: number()
        .integer('Mes deve ser um numero inteiro')
        .min(1, 'Mes deve estar entre 1 e 12')
        .max(12, 'Mes deve estar entre 1 e 12')
        .optional()
        .transform((value) => (isNaN(value) ? undefined : value))
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export const DashboardChartsQuerySchema = object({
    tenantId: string().uuid('ID do tenant invalido').required('Tenant ID e obrigatorio'),
    startDate: string()
        .matches(periodRegex, 'Data inicial deve estar no formato YYYY-MM')
        .optional(),
    endDate: string()
        .matches(periodRegex, 'Data final deve estar no formato YYYY-MM')
        .optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export type IDashboardSummaryQuery = InferType<typeof DashboardSummaryQuerySchema>;
export type IDashboardChartsQuery = InferType<typeof DashboardChartsQuerySchema>;
