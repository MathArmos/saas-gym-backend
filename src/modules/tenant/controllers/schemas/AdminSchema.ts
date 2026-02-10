import { string, object, InferType } from 'yup';

// Strong password: 12-72 chars, uppercase, lowercase, digit, special char
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]).{12,}$/;

// CPF validation with checksum verification
function isValidCPF(cpf: string | undefined): boolean {
    if (!cpf) return true; // Optional field

    // Remove non-digits
    const cleanCPF = cpf.replace(/\D/g, '');

    // Must have exactly 11 digits
    if (cleanCPF.length !== 11) return false;

    // Reject known invalid CPFs (all same digits)
    if (/^(\d)\1{10}$/.test(cleanCPF)) return false;

    // Validate checksum digits
    let sum = 0;
    let remainder;

    // Validate first digit
    for (let i = 1; i <= 9; i++) {
        sum += parseInt(cleanCPF.substring(i - 1, i)) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.substring(9, 10))) return false;

    // Validate second digit
    sum = 0;
    for (let i = 1; i <= 10; i++) {
        sum += parseInt(cleanCPF.substring(i - 1, i)) * (12 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.substring(10, 11))) return false;

    return true;
}

export const CreateAdminSchema = object({
    email: string()
        .email('Email invalido')
        .transform((value) => value?.trim().toLowerCase())
        .required('Email e obrigatorio'),
    password: string()
        .min(12, 'Senha deve ter no minimo 12 caracteres')
        .max(72, 'Senha nao pode ter mais de 72 caracteres')
        .matches(
            passwordRegex,
            'Senha deve conter: letra maiuscula, minuscula, numero e caractere especial'
        )
        .required('Senha e obrigatoria'),
    name: string()
        .transform((value) => value?.trim())
        .min(2, 'Nome deve ter no minimo 2 caracteres')
        .required('Nome e obrigatorio'),
    phone: string()
        .transform((value) => value?.trim())
        .required('Telefone e obrigatorio'),
    cpf: string()
        .length(11, 'CPF deve ter 11 digitos')
        .test('is-valid-cpf', 'CPF invalido', isValidCPF)
        .optional(),
    role: string().oneOf(['ADMIN', 'MANAGER', 'TRAINER', 'RECEPTIONIST'], 'Role invalida').optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export const UpdateAdminSchema = object({
    email: string()
        .email('Email invalido')
        .transform((value) => value?.trim().toLowerCase())
        .optional(),
    password: string()
        .min(12, 'Senha deve ter no minimo 12 caracteres')
        .max(72, 'Senha nao pode ter mais de 72 caracteres')
        .matches(
            passwordRegex,
            'Senha deve conter: letra maiuscula, minuscula, numero e caractere especial'
        )
        .optional(),
    name: string()
        .transform((value) => value?.trim())
        .min(2, 'Nome deve ter no minimo 2 caracteres')
        .optional(),
    phone: string()
        .transform((value) => value?.trim())
        .optional(),
    cpf: string()
        .length(11, 'CPF deve ter 11 digitos')
        .test('is-valid-cpf', 'CPF invalido', isValidCPF)
        .optional(),
    role: string().oneOf(['ADMIN', 'MANAGER', 'TRAINER', 'RECEPTIONIST'], 'Role invalida').optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export type ICreateAdmin = InferType<typeof CreateAdminSchema>;
export type IUpdateAdmin = InferType<typeof UpdateAdminSchema>;
