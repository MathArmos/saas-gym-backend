import { string, object, InferType, boolean } from "yup";

export const CreateTenantSchema = object().shape({
    cnpj: string().required().length(14),
    name: string().required().min(3),
    email: string().email().required(),
    phone: string().required().min(10),
    slug: string().required().min(3)
});

export const UpdateTenantSchema = object().shape({
    name: string().min(3),
    email: string().email(),
    phone: string().min(10),
    slug: string().min(3),
    gatewayApiKey: string(),
    isActive: boolean(),
    status: string().oneOf(['ACTIVE', 'SUSPENDED', 'CANCELLED'])
}).noUnknown(true, 'Campos desconhecidos não são permitidos');

export type ICreateTenant = InferType<typeof CreateTenantSchema>;
export type IUpdateTenant = InferType<typeof UpdateTenantSchema>;