import { string, object, InferType, boolean } from "yup";

// CNPJ validation regex (14 digits only)
const cnpjRegex = /^\d{14}$/;

export const CreateTenantSchema = object().shape({
    cnpj: string()
        .required('CNPJ é obrigatório')
        .length(14, 'CNPJ deve ter 14 dígitos')
        .matches(cnpjRegex, 'CNPJ deve conter apenas números'),
    name: string()
        .required('Nome é obrigatório')
        .min(3, 'Nome deve ter no mínimo 3 caracteres')
        .transform((value) => value?.trim()),
    email: string()
        .email('Email inválido')
        .required('Email é obrigatório')
        .transform((value) => value?.trim().toLowerCase()), // Prevents duplicates: admin@test.com vs Admin@test.com
    phone: string()
        .required('Telefone é obrigatório')
        .min(10, 'Telefone deve ter no mínimo 10 dígitos')
        .transform((value) => value?.trim()),
    slug: string()
        .required('Slug é obrigatório')
        .min(3, 'Slug deve ter no mínimo 3 caracteres')
        .transform((value) => value?.trim().toLowerCase())
}).strict();

export const UpdateTenantSchema = object().shape({
    name: string()
        .min(3, 'Nome deve ter no mínimo 3 caracteres')
        .transform((value) => value?.trim()),
    email: string()
        .email('Email inválido')
        .transform((value) => value?.trim().toLowerCase()),
    phone: string()
        .min(10, 'Telefone deve ter no mínimo 10 dígitos')
        .transform((value) => value?.trim()),
    slug: string()
        .min(3, 'Slug deve ter no mínimo 3 caracteres')
        .transform((value) => value?.trim().toLowerCase()),
    gatewayApiKey: string(),
    status: string().oneOf(['ACTIVE', 'SUSPENDED', 'CANCELLED'], 'Status inválido')
}).noUnknown(true, 'Campos desconhecidos não são permitidos').strict();

export type ICreateTenant = InferType<typeof CreateTenantSchema>;
export type IUpdateTenant = InferType<typeof UpdateTenantSchema>;