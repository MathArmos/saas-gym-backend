import { string, object, InferType } from 'yup';

export const CreateModalitySchema = object({
    tenantId: string().uuid('ID do tenant invalido').required('Tenant ID e obrigatorio'),
    name: string().min(2, 'Nome deve ter no minimo 2 caracteres').required('Nome e obrigatorio')
}).strict();

export const UpdateModalitySchema = object({
    name: string().min(2, 'Nome deve ter no minimo 2 caracteres').optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export type ICreateModality = InferType<typeof CreateModalitySchema>;
export type IUpdateModality = InferType<typeof UpdateModalitySchema>;
