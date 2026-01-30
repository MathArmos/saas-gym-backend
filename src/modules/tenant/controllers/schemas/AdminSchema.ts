import { string, object, InferType } from 'yup';

export const CreateAdminSchema = object({
    tenantId: string().uuid('ID do tenant invalido').required('Tenant ID e obrigatorio'),
    email: string().email('Email invalido').required('Email e obrigatorio'),
    password: string().min(6, 'Senha deve ter no minimo 6 caracteres').required('Senha e obrigatoria'),
    name: string().min(2, 'Nome deve ter no minimo 2 caracteres').required('Nome e obrigatorio'),
    phone: string().required('Telefone e obrigatorio'),
    cpf: string().length(11, 'CPF deve ter 11 digitos').optional(),
    role: string().oneOf(['ADMIN', 'MANAGER', 'TRAINER', 'RECEPTIONIST'], 'Role invalida').optional()
}).strict();

export const UpdateAdminSchema = object({
    email: string().email('Email invalido').optional(),
    password: string().min(6, 'Senha deve ter no minimo 6 caracteres').optional(),
    name: string().min(2, 'Nome deve ter no minimo 2 caracteres').optional(),
    phone: string().optional(),
    cpf: string().length(11, 'CPF deve ter 11 digitos').optional(),
    role: string().oneOf(['ADMIN', 'MANAGER', 'TRAINER', 'RECEPTIONIST'], 'Role invalida').optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export type ICreateAdmin = InferType<typeof CreateAdminSchema>;
export type IUpdateAdmin = InferType<typeof UpdateAdminSchema>;
