import { string, object, InferType } from 'yup';

export const CreateModalitySchema = object({
    tenantId: string().uuid('ID do tenant invalido').required('Tenant ID e obrigatorio'),
    name: string()
        .transform((value) => value?.trim())
        .min(2, 'Nome deve ter no minimo 2 caracteres')
        .max(100, 'Nome nao pode ter mais de 100 caracteres')
        .required('Nome e obrigatorio')
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export const UpdateModalitySchema = object({
    name: string()
        .transform((value) => value?.trim())
        .min(2, 'Nome deve ter no minimo 2 caracteres')
        .max(100, 'Nome nao pode ter mais de 100 caracteres')
        .optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export type ICreateModality = InferType<typeof CreateModalitySchema>;
export type IUpdateModality = InferType<typeof UpdateModalitySchema>;
