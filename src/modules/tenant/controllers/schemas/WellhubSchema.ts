import { string, object, number, boolean, InferType } from 'yup';

export const WellhubWebhookSchema = object({
    event_type: string().required('event_type e obrigatorio'),
    event_data: object({
        user: object({
            unique_token: string().required('unique_token e obrigatorio'),
            first_name: string().required('first_name e obrigatorio'),
            last_name: string().required('last_name e obrigatorio'),
            email: string().email('Email invalido').optional(),
            phone_number: string().optional()
        }).required('user e obrigatorio'),
        gym: object({
            id: number().integer().positive().required('gym.id e obrigatorio'),
            title: string().optional(),
            product: object({
                id: number().integer().positive().required('product.id e obrigatorio'),
                description: string().required('product.description e obrigatoria')
            }).optional().default(undefined)
        }).required('gym e obrigatorio'),
        timestamp: number().required('timestamp e obrigatorio')
    }).required('event_data e obrigatorio')
}).noUnknown(false);

export const CreateWellhubConfigSchema = object({
    tenantId: string().uuid('ID do tenant invalido').required('Tenant ID e obrigatorio'),
    wellhubGymId: number()
        .integer('Gym ID deve ser um numero inteiro')
        .positive('Gym ID deve ser positivo')
        .required('Wellhub Gym ID e obrigatorio'),
    webhookSecret: string()
        .min(32, 'Webhook secret deve ter no minimo 32 caracteres')
        .max(256, 'Webhook secret deve ter no maximo 256 caracteres')
        .optional(),
    authToken: string()
        .min(10, 'Auth token deve ter no minimo 10 caracteres')
        .max(512, 'Auth token deve ter no maximo 512 caracteres')
        .optional()
}).strict();

export const UpdateWellhubConfigSchema = object({
    wellhubGymId: number()
        .integer('Gym ID deve ser um numero inteiro')
        .positive('Gym ID deve ser positivo')
        .optional(),
    webhookSecret: string()
        .min(32, 'Webhook secret deve ter no minimo 32 caracteres')
        .max(256, 'Webhook secret deve ter no maximo 256 caracteres')
        .optional(),
    authToken: string()
        .min(10, 'Auth token deve ter no minimo 10 caracteres')
        .max(512, 'Auth token deve ter no maximo 512 caracteres')
        .optional(),
    isActive: boolean().optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export type IWellhubWebhook = InferType<typeof WellhubWebhookSchema>;
export type ICreateWellhubConfig = InferType<typeof CreateWellhubConfigSchema>;
export type IUpdateWellhubConfig = InferType<typeof UpdateWellhubConfigSchema>;
