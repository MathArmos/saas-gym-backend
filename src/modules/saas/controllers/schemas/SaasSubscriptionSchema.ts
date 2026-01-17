import { string, object, InferType } from "yup";

export const CreateSaasSubscriptionSchema = object().shape({
    tenantId: string().uuid().required(),
    planId: string().uuid().required(),
    billingType: string().oneOf(['BOLETO', 'CREDIT_CARD', 'PIX', 'UNDEFINED']).required()
});

export const UpdateSaasSubscriptionSchema = object().shape({
    status: string().oneOf(['PENDING', 'ACTIVE', 'SUSPENDED', 'CANCELLED'])
}).noUnknown(true, 'Campos desconhecidos não são permitidos');

export type ICreateSaasSubscription = InferType<typeof CreateSaasSubscriptionSchema>;
export type IUpdateSaasSubscription = InferType<typeof UpdateSaasSubscriptionSchema>;