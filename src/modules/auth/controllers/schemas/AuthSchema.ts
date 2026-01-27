import { string, object, InferType } from "yup";

export const LoginSchema = object({
    email: string().email('Email invalido').required('Email e obrigatorio'),
    password: string().required('Senha e obrigatoria'),
    userType: string()
        .oneOf(['saas_admin', 'admin', 'user'], 'Tipo de usuario invalido')
        .required('Tipo de usuario e obrigatorio'),
    tenantSlug: string().when('userType', {
        is: (val: string) => val === 'admin' || val === 'user',
        then: (schema) => schema.required('Slug do tenant e obrigatorio'),
        otherwise: (schema) => schema.optional()
    })
}).strict();

export type ILoginRequest = InferType<typeof LoginSchema>;