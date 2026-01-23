// src/shared/integrations/errors/PaymentGatewayErrorHelper.ts
import {
    PaymentGatewayError,
    PaymentGatewayNotFoundError,
    PaymentGatewayBadRequestError,
    PaymentGatewayUnauthorizedError,
    PaymentGatewayRateLimitError,
    PaymentGatewayUnknownError
} from './PaymentGatewayErrors';

/**
 * Traduz erros do gateway de pagamento para erros de domínio da aplicação.
 */
export class PaymentGatewayErrorHelper {
    /**
     * Recebe um PaymentGatewayError e retorna um Error de domínio com mensagem amigável.
     */
    static mapToDomainError(error: PaymentGatewayError, context?: string): Error {
        if (error instanceof PaymentGatewayNotFoundError) {
            return new Error(`${context || 'Recurso'} não encontrado`);
        }
        if (error instanceof PaymentGatewayBadRequestError) {
            const details = (error.details?.errors?.[0]?.description) || '';
            return new Error(`${context || 'Operação'} inválida${details ? `: ${details}` : ''}`);
        }
        if (error instanceof PaymentGatewayUnauthorizedError) {
            return new Error('Falha de autenticação no gateway de pagamento');
        }
        if (error instanceof PaymentGatewayRateLimitError) {
            return new Error('Limite de requisições do gateway atingido. Tente novamente mais tarde.');
        }
        return new Error('Erro desconhecido ao se comunicar com o gateway');
    }
}
