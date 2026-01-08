import { string, object } from "yup";

export const CreateTenantSchema = object().shape({
    id: string().required(),
    cnpj: string().required().min(11).max(12),
    name: string().required(),
    email: string().email().required(),
    password: string().required().min(8).max(16)
});