import { string, object, date, InferType } from 'yup';

// CPF validation with checksum verification
function isValidCPF(cpf: string | undefined): boolean {
    if (!cpf) return false;

    const cleanCPF = cpf.replace(/\D/g, '');

    if (cleanCPF.length !== 11) return false;
    if (/^(\d)\1{10}$/.test(cleanCPF)) return false;

    let sum = 0;
    let remainder;

    for (let i = 1; i <= 9; i++) {
        sum += parseInt(cleanCPF.substring(i - 1, i)) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.substring(9, 10))) return false;

    sum = 0;
    for (let i = 1; i <= 10; i++) {
        sum += parseInt(cleanCPF.substring(i - 1, i)) * (12 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cleanCPF.substring(10, 11))) return false;

    return true;
}

// Schema para dados do cartão de crédito
const CreditCardSchema = object({
    holderName: string().required('Nome do titular e obrigatorio'),
    number: string()
        .matches(/^\d{13,19}$/, 'Numero do cartao invalido')
        .required('Numero do cartao e obrigatorio'),
    expiryMonth: string()
        .matches(/^(0[1-9]|1[0-2])$/, 'Mes de validade invalido (01-12)')
        .required('Mes de validade e obrigatorio'),
    expiryYear: string()
        .matches(/^\d{4}$/, 'Ano de validade invalido (YYYY)')
        .required('Ano de validade e obrigatorio'),
    ccv: string()
        .matches(/^\d{3,4}$/, 'CVV invalido')
        .required('CVV e obrigatorio')
});

export const CreateMemberSchema = object({
    name: string().min(2, 'Nome deve ter no minimo 2 caracteres').required('Nome e obrigatorio'),
    cpf: string()
        .transform((value) => value?.replace(/\D/g, ''))
        .length(11, 'CPF deve ter 11 digitos')
        .test('is-valid-cpf', 'CPF invalido', isValidCPF)
        .required('CPF e obrigatorio'),
    birthDate: string()
        .matches(/^\d{4}-\d{2}-\d{2}$/, 'Data de nascimento deve estar no formato YYYY-MM-DD')
        .required('Data de nascimento e obrigatoria'),
    gender: string().oneOf(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'], 'Genero invalido').optional(),
    address: string().optional(),
    addressNumber: string().optional(),
    addressComplement: string().optional(),
    postalCode: string()
        .matches(/^\d{8}$/, 'CEP deve ter 8 digitos')
        .optional(),
    phone: string().required('Telefone e obrigatorio'),
    mobilePhone: string().optional(),
    email: string().email('Email invalido').trim().lowercase().required('Email e obrigatorio'),
    planId: string().uuid('ID do plano invalido').required('Plano e obrigatorio'),
    paymentMethod: string()
        .oneOf(['PIX', 'CREDIT_CARD', 'DEBIT_ACCOUNT', 'BOLETO'], 'Metodo de pagamento invalido')
        .required('Metodo de pagamento e obrigatorio'),
    serialCatraca: string().optional(),
    membershipStartsAt: date().optional(),
    createdByUserId: string().uuid('ID do usuario invalido').optional(),
    // Campos para cartão de crédito (obrigatórios quando paymentMethod é CREDIT_CARD)
    creditCard: CreditCardSchema.optional(),
    remoteIp: string().optional()
}).strict().test(
    'credit-card-required',
    'Dados do cartao de credito sao obrigatorios para pagamento com cartao',
    function (values) {
        if (values.paymentMethod === 'CREDIT_CARD') {
            if (!values.creditCard) {
                return this.createError({
                    path: 'creditCard',
                    message: 'Dados do cartao de credito sao obrigatorios para pagamento com cartao'
                });
            }
            if (!values.remoteIp) {
                return this.createError({
                    path: 'remoteIp',
                    message: 'IP do cliente e obrigatorio para pagamento com cartao (preenchido automaticamente pelo servidor)'
                });
            }
            if (!values.postalCode) {
                return this.createError({
                    path: 'postalCode',
                    message: 'CEP e obrigatorio para pagamento com cartao'
                });
            }
            if (!values.addressNumber) {
                return this.createError({
                    path: 'addressNumber',
                    message: 'Numero do endereco e obrigatorio para pagamento com cartao'
                });
            }
        }
        return true;
    }
);

export const UpdateMemberSchema = object({
    name: string().min(2, 'Nome deve ter no minimo 2 caracteres').optional(),
    gender: string().oneOf(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'], 'Genero invalido').optional(),
    address: string().optional(),
    addressNumber: string().optional(),
    addressComplement: string().optional(),
    postalCode: string()
        .matches(/^\d{8}$/, 'CEP deve ter 8 digitos')
        .optional(),
    phone: string().optional(),
    mobilePhone: string().optional(),
    email: string().email('Email invalido').trim().lowercase().optional(),
    planId: string().uuid('ID do plano invalido').optional(),
    paymentMethod: string()
        .oneOf(['PIX', 'CREDIT_CARD', 'DEBIT_ACCOUNT', 'BOLETO'], 'Metodo de pagamento invalido')
        .optional(),
    serialCatraca: string().optional(),
    membershipStartsAt: date().optional(),
    membershipExpiresAt: date().optional(),
    status: string()
        .oneOf(['PENDING', 'ACTIVE', 'EXPIRED', 'OVERDUE', 'CANCELLED'], 'Status invalido')
        .optional()
}).noUnknown(true, 'Campos desconhecidos nao sao permitidos');

export type ICreateMember = InferType<typeof CreateMemberSchema>;
export type IUpdateMember = InferType<typeof UpdateMemberSchema>;
