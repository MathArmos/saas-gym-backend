/**
 * Yup Schemas para GatewayConfig
 */

import * as yup from 'yup';

const validProviders = ['ASAAS', 'STRIPE', 'PAGSEGURO', 'MOCK'] as const;
const validEnvironments = ['SANDBOX', 'PRODUCTION'] as const;

export const ConnectGatewaySchema = yup.object().shape({
    tenantId: yup
        .string()
        .uuid('tenantId deve ser um UUID válido')
        .required('tenantId é obrigatório'),

    provider: yup
        .string()
        .oneOf([...validProviders], `provider deve ser um dos: ${validProviders.join(', ')}`)
        .required('provider é obrigatório'),

    apiKey: yup
        .string()
        .when('provider', {
            is: 'MOCK',
            then: (schema) => schema.optional().default('mock_api_key'),
            otherwise: (schema) => schema.min(10, 'apiKey deve ter no mínimo 10 caracteres').required('apiKey é obrigatório')
        }),

    environment: yup
        .string()
        .oneOf([...validEnvironments], `environment deve ser um dos: ${validEnvironments.join(', ')}`)
        .required('environment é obrigatório'),

    webhookSecret: yup
        .string()
        .optional()
});

export const UpdateGatewayConfigSchema = yup.object().shape({
    apiKey: yup
        .string()
        .min(10, 'apiKey deve ter no mínimo 10 caracteres')
        .optional(),

    environment: yup
        .string()
        .oneOf([...validEnvironments], `environment deve ser um dos: ${validEnvironments.join(', ')}`)
        .optional(),

    webhookSecret: yup
        .string()
        .optional(),

    isActive: yup
        .boolean()
        .optional()
});
