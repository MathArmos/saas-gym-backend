import AsaasWebhookProcessor from '../AsaasWebhookProcessor';

describe('AsaasWebhookProcessor - Validation', () => {
    let processor: AsaasWebhookProcessor;

    beforeEach(() => {
        processor = new AsaasWebhookProcessor();
    });

    describe('validatePayload - Valid Payloads', () => {
        it('should accept valid PAYMENT_RECEIVED payload', () => {
            const validPayload = {
                id: 'evt_123',
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_123',
                    subscription: 'sub_456',
                    customer: 'cus_789',
                    value: 100.50,
                    status: 'RECEIVED',
                    confirmedDate: '2024-01-15',
                    paymentDate: '2024-01-15'
                }
            };

            expect(processor.validatePayload(validPayload)).toBe(true);
        });

        it('should accept payload without optional fields', () => {
            const minimalPayload = {
                id: 'evt_456',
                event: 'PAYMENT_CREATED',
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100,
                    status: 'PENDING'
                }
            };

            expect(processor.validatePayload(minimalPayload)).toBe(true);
        });

        it('should accept payload without payment object (for some events)', () => {
            const payloadWithoutPayment = {
                id: 'evt_123',
                event: 'PAYMENT_DELETED'
            };

            expect(processor.validatePayload(payloadWithoutPayment)).toBe(true);
        });

        it('should accept all valid event types', () => {
            const validEvents = [
                'PAYMENT_CREATED', 'PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED',
                'PAYMENT_OVERDUE', 'PAYMENT_REFUNDED', 'PAYMENT_DELETED',
                'PAYMENT_RESTORED', 'PAYMENT_ANTICIPATED',
                'PAYMENT_AWAITING_RISK_ANALYSIS', 'PAYMENT_APPROVED_BY_RISK_ANALYSIS',
                'PAYMENT_REPROVED_BY_RISK_ANALYSIS', 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED',
                'PAYMENT_CHARGEBACK_REQUESTED', 'PAYMENT_CHARGEBACK_DISPUTE'
            ];

            validEvents.forEach(event => {
                const payload = {
                    id: 'evt_123',
                    event,
                    payment: {
                        id: 'pay_123',
                        customer: 'cus_789',
                        value: 100,
                        status: 'PENDING'
                    }
                };

                expect(processor.validatePayload(payload)).toBe(true);
            });
        });
    });

    describe('validatePayload - Invalid Payloads (Security)', () => {
        it('should reject payload without event field', () => {
            const invalidPayload = {
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100,
                    status: 'PENDING'
                }
            };

            expect(processor.validatePayload(invalidPayload)).toBe(false);
        });

        it('should reject payload with invalid event type', () => {
            const invalidPayload = {
                event: 'HACKER_EVENT',
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100,
                    status: 'PENDING'
                }
            };

            expect(processor.validatePayload(invalidPayload)).toBe(false);
        });

        it('should reject payload with malformed payment object', () => {
            const invalidPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    // Missing required 'id' field
                    customer: 'cus_789',
                    value: 100,
                    status: 'PENDING'
                }
            };

            expect(processor.validatePayload(invalidPayload)).toBe(false);
        });

        it('should reject payload with extra unexpected fields (strict mode)', () => {
            const invalidPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100,
                    status: 'PENDING'
                },
                maliciousField: 'DROP TABLE users;' // SQL injection attempt
            };

            expect(processor.validatePayload(invalidPayload)).toBe(false);
        });

        it('should reject null payload', () => {
            expect(processor.validatePayload(null)).toBe(false);
        });

        it('should reject undefined payload', () => {
            expect(processor.validatePayload(undefined)).toBe(false);
        });

        it('should reject non-object payload', () => {
            expect(processor.validatePayload('string')).toBe(false);
            expect(processor.validatePayload(123)).toBe(false);
            expect(processor.validatePayload(true)).toBe(false);
        });

        it('should reject empty object', () => {
            expect(processor.validatePayload({})).toBe(false);
        });

        it('should reject payload with event as non-string', () => {
            const invalidPayload = {
                event: 123, // Should be string
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100,
                    status: 'PENDING'
                }
            };

            expect(processor.validatePayload(invalidPayload)).toBe(false);
        });

        it('should reject payload with missing customer in payment', () => {
            const invalidPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_123',
                    // Missing required 'customer' field
                    value: 100,
                    status: 'PENDING'
                }
            };

            expect(processor.validatePayload(invalidPayload)).toBe(false);
        });

        it('should reject payload with missing value in payment', () => {
            const invalidPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    // Missing required 'value' field
                    status: 'PENDING'
                }
            };

            expect(processor.validatePayload(invalidPayload)).toBe(false);
        });

        it('should reject payload with missing status in payment', () => {
            const invalidPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100
                    // Missing required 'status' field
                }
            };

            expect(processor.validatePayload(invalidPayload)).toBe(false);
        });
    });

    describe('normalizePayload - Event Mapping', () => {
        it('should map PAYMENT_RECEIVED to normalized format', () => {
            const payload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_123',
                    subscription: 'sub_456',
                    customer: 'cus_789',
                    value: 100.50,
                    status: 'RECEIVED',
                    paymentDate: '2024-01-15T10:30:00Z'
                }
            };

            const normalized = processor.normalizePayload(payload);

            expect(normalized.event).toBe('PAYMENT_RECEIVED');
            expect(normalized.gatewayPaymentId).toBe('pay_123');
            expect(normalized.gatewaySubscriptionId).toBe('sub_456');
            expect(normalized.gatewayCustomerId).toBe('cus_789');
            expect(normalized.value).toBe(100.50);
            expect(normalized.paidAt).toEqual(new Date('2024-01-15T10:30:00Z'));
            expect(normalized.rawPayload).toEqual(payload);
        });

        it('should map PAYMENT_DELETED to PAYMENT_CANCELLED', () => {
            const payload = {
                event: 'PAYMENT_DELETED',
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100,
                    status: 'DELETED'
                }
            };

            const normalized = processor.normalizePayload(payload);

            expect(normalized.event).toBe('PAYMENT_CANCELLED');
        });

        it('should map PAYMENT_REPROVED_BY_RISK_ANALYSIS to PAYMENT_FAILED', () => {
            const payload = {
                event: 'PAYMENT_REPROVED_BY_RISK_ANALYSIS',
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100,
                    status: 'REPROVED'
                }
            };

            const normalized = processor.normalizePayload(payload);

            expect(normalized.event).toBe('PAYMENT_FAILED');
        });

        it('should handle payload without subscription', () => {
            const payload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100,
                    status: 'RECEIVED'
                }
            };

            const normalized = processor.normalizePayload(payload);

            expect(normalized.gatewaySubscriptionId).toBeNull();
        });

        it('should handle payload without paymentDate', () => {
            const payload = {
                event: 'PAYMENT_CREATED',
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100,
                    status: 'PENDING'
                }
            };

            const normalized = processor.normalizePayload(payload);

            expect(normalized.paidAt).toBeNull();
        });

        it('should use confirmedDate as fallback when paymentDate is null (credit card PAYMENT_CONFIRMED)', () => {
            const payload = {
                id: 'evt_15e444ff9b9ab9ec',
                event: 'PAYMENT_CONFIRMED',
                payment: {
                    id: 'pay_8fu0v7de83meoim3',
                    customer: 'cus_000007619348',
                    value: 150,
                    status: 'CONFIRMED',
                    confirmedDate: '2026-02-28',
                    paymentDate: null
                }
            };

            const normalized = processor.normalizePayload(payload);

            expect(normalized.paidAt).toEqual(new Date('2026-02-28'));
        });

        it('should prefer paymentDate over confirmedDate when both are present', () => {
            const payload = {
                id: 'evt_abc',
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_123',
                    customer: 'cus_789',
                    value: 100,
                    status: 'RECEIVED',
                    confirmedDate: '2026-02-27',
                    paymentDate: '2026-02-28'
                }
            };

            const normalized = processor.normalizePayload(payload);

            expect(normalized.paidAt).toEqual(new Date('2026-02-28'));
        });
    });
});
