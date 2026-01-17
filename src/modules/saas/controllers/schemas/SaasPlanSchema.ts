import { string, object, number, array, InferType, boolean } from "yup";

export const CreateSaasPlanData = object().shape({
    name: string().required("Nome é obrigatório").min(3),
    interval: string().required("Intervalo é obrigatório").oneOf(
        ['MONTHLY', 'QUARTERLY', 'SEMIANNUALLY', 'YEARLY'],
        "Intervalo deve ser MONTHLY, QUARTERLY, SEMIANNUALLY ou YEARLY"
    ),
    priceCents: number().required("Preço é obrigatório").positive().integer().min(100),
    paymentMethods: array()
        .of(string().oneOf(['PIX', 'CREDIT_CARD', 'BOLETO']))
        .min(1, "Pelo menos um método de pagamento é obrigatório")
        .required(),
    features: object().optional().nullable(),
    gatewayProductId: string().optional(),
});

export const UpdateSaasPlanData = object().shape({
    name: string().min(3),
    interval: string().oneOf(
        ['MONTHLY', 'QUARTERLY', 'SEMIANNUALLY', 'YEARLY'],
        "Intervalo deve ser MONTHLY, QUARTERLY, SEMIANNUALLY ou YEARLY"
    ),
    priceCents: number().positive().integer().min(100),
    paymentMethods: array()
        .of(string().oneOf(['PIX', 'CREDIT_CARD', 'BOLETO']))
        .min(1, "Pelo menos um método de pagamento é obrigatório"),
    features: object().optional().nullable(),
    gatewayProductId: string(),
    isActive: boolean(),
}).noUnknown(true, 'Campos desconhecidos não são permitidos');

export type ICreateSaasPlan = InferType<typeof CreateSaasPlanData>;
export type IUpdateSaasPlan = InferType<typeof UpdateSaasPlanData>;