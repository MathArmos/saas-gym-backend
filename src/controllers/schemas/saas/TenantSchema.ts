import { string, object, InferType } from "yup";

export const CreateTenantSchema = object().shape({
    cnpj: string().required().length(14),
    name: string().required().min(3),
    email: string().email().required(),
    phone: string().required().min(10),
    slug: string().required().min(3)
});

export type ICreateTenant = InferType<typeof CreateTenantSchema>;