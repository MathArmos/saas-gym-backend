import { string, object, InferType } from 'yup';

// Password: 12-72 chars, uppercase, lowercase, digit, special char
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]).{12,}$/;

export const CreateUserSchema = object({
    email: string()
        .email('Email invalido')
        .trim()
        .lowercase()
        .required('Email e obrigatorio'),
    password: string()
        .min(12, 'Senha deve ter no minimo 12 caracteres')
        .max(72, 'Senha nao pode ter mais de 72 caracteres')
        .matches(
            passwordRegex,
            'Senha deve conter: letra maiuscula, minuscula, numero e caractere especial'
        )
        .required('Senha e obrigatoria'),
    name: string().min(2, 'Nome deve ter no minimo 2 caracteres').required('Nome e obrigatorio'),
    phone: string().required('Telefone e obrigatorio'),
    cpf: string().length(11, 'CPF deve ter 11 digitos').optional(),
    role: string().oneOf(['ADMIN', 'MANAGER', 'TRAINER', 'RECEPTIONIST'], 'Role invalida').optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export const UpdateUserSchema = object({
    email: string()
        .email('Email invalido')
        .trim()
        .lowercase()
        .optional(),
    password: string()
        .min(12, 'Senha deve ter no minimo 12 caracteres')
        .max(72, 'Senha nao pode ter mais de 72 caracteres')
        .matches(
            passwordRegex,
            'Senha deve conter: letra maiuscula, minuscula, numero e caractere especial'
        )
        .optional(),
    name: string().min(2, 'Nome deve ter no minimo 2 caracteres').optional(),
    phone: string().optional(),
    cpf: string().length(11, 'CPF deve ter 11 digitos').optional(),
    role: string().oneOf(['ADMIN', 'MANAGER', 'TRAINER', 'RECEPTIONIST'], 'Role invalida').optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export type ICreateUser = InferType<typeof CreateUserSchema>;
export type IUpdateUser = InferType<typeof UpdateUserSchema>;   