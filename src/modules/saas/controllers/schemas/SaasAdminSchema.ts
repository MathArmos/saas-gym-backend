import { string, object, InferType } from "yup";

// Password must have:
// - Min 12 characters (max 72 due to bcrypt limitation)
// - At least 1 uppercase letter
// - At least 1 lowercase letter
// - At least 1 number
// - At least 1 special character (any non-alphanumeric)
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{12,}$/;

export const CreateSaasAdminSchema = object({
    email: string()
        .email()
        .trim()
        .lowercase() // Normalize email to lowercase
        .required(),
    password: string()
        .min(12, 'Senha deve ter no mínimo 12 caracteres')
        .max(72, 'Senha não pode ter mais de 72 caracteres')
        .matches(
            passwordRegex,
            'Senha deve conter: letra maiúscula, minúscula, número e caractere especial'
        )
        .required(),
    name: string()
        .min(2)
        .max(100)
        .required(),
    role: string().oneOf(['SUPER_ADMIN', 'SUPPORT', 'DEVELOPER']).required()
}).strict();

export const UpdateSaasAdminSchema = object({
    email: string()
        .email()
        .trim()
        .lowercase() // Normalize email to lowercase
        .optional(),
    password: string()
        .min(12, 'Senha deve ter no mínimo 12 caracteres')
        .max(72, 'Senha não pode ter mais de 72 caracteres')
        .matches(
            passwordRegex,
            'Senha deve conter: letra maiúscula, minúscula, número e caractere especial'
        )
        .optional(),
    name: string()
        .min(2)
        .max(100)
        .optional(),
    role: string().oneOf(['SUPER_ADMIN', 'SUPPORT', 'DEVELOPER']).optional()
}).noUnknown(true, 'Unknown fields are not allowed');

export type ICreateSaasAdmin = InferType<typeof CreateSaasAdminSchema>;
export type IUpdateSaasAdmin = InferType<typeof UpdateSaasAdminSchema>;
