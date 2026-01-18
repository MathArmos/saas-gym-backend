import { string, object, InferType } from "yup";

export const CreateSaasAdminSchema = object({
    email: string().email().required(),
    password: string().min(6).required(),
    name: string().min(2).required(),
    role: string().oneOf(['SUPER_ADMIN', 'SUPPORT', 'DEVELOPER']).required()
}).strict();

export const UpdateSaasAdminSchema = object({
    email: string().email().optional(),
    password: string().min(6).optional(),
    name: string().min(2).optional(),
    role: string().oneOf(['SUPER_ADMIN', 'SUPPORT', 'DEVELOPER']).optional()
}).noUnknown(true, 'Unknown fields are not allowed');

export type ICreateSaasAdmin = InferType<typeof CreateSaasAdminSchema>;
export type IUpdateSaasAdmin = InferType<typeof UpdateSaasAdminSchema>;
