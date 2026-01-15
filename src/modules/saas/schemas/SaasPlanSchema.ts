import { string, object, number, array, InferType } from "yup";

export const CreateSaasPlanSchema = object().shape({
    name: string().required("Nome é obrigatório").min(3),
    description: string().optional().min(10),
    priceCents: number().required("Preço é obrigatório").positive().integer().min(100),
    interval: string().required().oneOf(['MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'YEARLY']),
    billingType: string().required().oneOf(['UNIQUE', 'RECURRING']),
    paymentMethods: array()
        .of(string().oneOf(['PIX', 'CREDIT_CARD', 'BOLETO']))
        .min(1, "Pelo menos um método de pagamento é obrigatório")
        .required(),
    features: array().of(string().min(3)).optional(),
});

export const UpdateSaasPlanSchema = object().shape({
    name: string().min(3),
    description: string().min(10),
    priceCents: number().positive().integer().min(100),
    interval: string().oneOf(['MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'YEARLY']),
    billingType: string().oneOf(['UNIQUE', 'RECURRING']),
    paymentMethods: array()
        .of(string().oneOf(['PIX', 'CREDIT_CARD', 'BOLETO']))
        .min(1, "Pelo menos um método de pagamento é obrigatório"),
    features: array().of(string().min(3)).optional(),
});

export type ICreateSaasPlan = InferType<typeof CreateSaasPlanSchema>;
export type IUpdateSaasPlan = InferType<typeof UpdateSaasPlanSchema>;