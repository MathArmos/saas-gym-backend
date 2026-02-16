import PasswordService from '../services/PasswordService.js';

describe('PasswordService Validation Tests - Edge Cases & Input Handling', () => {
    describe('Empty & Null Input Handling', () => {
        it('should hash empty string without error', async () => {
            const hash = await PasswordService.hash('');

            expect(hash).toBeDefined();
            expect(hash).toMatch(/^\$2[ayb]\$.{56}$/);
        });

        it('should compare empty string correctly', async () => {
            const hash = await PasswordService.hash('');

            const result = await PasswordService.compare('', hash);
            expect(result).toBe(true);
        });

        it('should reject null password in hash', async () => {
            await expect(async () => {
                await PasswordService.hash(null as any);
            }).rejects.toThrow();
        });

        it('should reject undefined password in hash', async () => {
            await expect(async () => {
                await PasswordService.hash(undefined as any);
            }).rejects.toThrow();
        });

        it('should reject null password in compare', async () => {
            const hash = await PasswordService.hash('TestPassword123!');

            await expect(async () => {
                await PasswordService.compare(null as any, hash);
            }).rejects.toThrow();
        });

        it('should reject undefined password in compare', async () => {
            const hash = await PasswordService.hash('TestPassword123!');

            await expect(async () => {
                await PasswordService.compare(undefined as any, hash);
            }).rejects.toThrow();
        });

        it('should reject null hash in compare', async () => {
            await expect(async () => {
                await PasswordService.compare('password', null as any);
            }).rejects.toThrow();
        });

        it('should reject undefined hash in compare', async () => {
            await expect(async () => {
                await PasswordService.compare('password', undefined as any);
            }).rejects.toThrow();
        });
    });

    describe('Type Validation', () => {
        it('should reject non-string types in hash (numbers)', async () => {
            await expect(async () => {
                await PasswordService.hash(123 as any);
            }).rejects.toThrow();
        });

        it('should reject non-string types in hash (boolean)', async () => {
            await expect(async () => {
                await PasswordService.hash(true as any);
            }).rejects.toThrow();
        });

        it('should reject non-string types in hash (objects)', async () => {
            await expect(async () => {
                await PasswordService.hash({ password: 'test' } as any);
            }).rejects.toThrow();
        });

        it('should reject non-string types in compare password', async () => {
            const hash = await PasswordService.hash('TestPassword123!');

            await expect(async () => {
                await PasswordService.compare(123 as any, hash);
            }).rejects.toThrow();
        });

        it('should handle string primitives correctly', async () => {
            // Use primitive string (not String object)
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();
            expect(hash).toMatch(/^\$2[ayb]\$.{56}$/);

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);
        });
    });

    describe('Length Edge Cases', () => {
        it('should handle single character password', async () => {
            const password = 'a';
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();
            expect(hash).toMatch(/^\$2[ayb]\$.{56}$/);

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);
        });

        it('should handle very long passwords (200+ chars)', async () => {
            const password = 'A'.repeat(200) + '!';
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();
            expect(hash).toMatch(/^\$2[ayb]\$.{56}$/);

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);
        });

        it('should handle maximum bcrypt length (72 bytes)', async () => {
            // bcrypt has max input of 72 bytes
            const password = 'A'.repeat(72);
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);
        });

        it('should handle passwords exceeding bcrypt limit (>72 bytes)', async () => {
            // bcrypt truncates input after 72 bytes
            const password = 'A'.repeat(100);
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);
        });

        it('should handle empty hash in compare', async () => {
            const result = await PasswordService.compare('password', '');
            expect(result).toBe(false);
        });

        it('should handle short invalid hash', async () => {
            const result = await PasswordService.compare('password', 'short');
            expect(result).toBe(false);
        });
    });

    describe('Special Characters & Encoding', () => {
        it('should handle unicode characters', async () => {
            const passwords = [
                '密码123!', // Chinese
                'パスワード123!', // Japanese
                '비밀번호123!', // Korean
                'كلمةالمرور123!', // Arabic
                'Пароль123!', // Russian
                '🔒🔑Password123!' // Emojis
            ];

            for (const password of passwords) {
                const hash = await PasswordService.hash(password);
                expect(hash).toBeDefined();

                const result = await PasswordService.compare(password, hash);
                expect(result).toBe(true);
            }
        });

        it('should handle all ASCII printable characters', async () => {
            const password = '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~0123456789ABCabc';
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);
        });

        it('should handle newlines and tabs', async () => {
            const passwords = [
                'Password\nWith\nNewlines123!',
                'Password\tWith\tTabs123!',
                'Password\r\nWith\r\nCRLF123!',
                'Password\rWith\rCR123!'
            ];

            for (const password of passwords) {
                const hash = await PasswordService.hash(password);
                const result = await PasswordService.compare(password, hash);
                expect(result).toBe(true);
            }
        });

        it('should handle null bytes in password', async () => {
            const password = 'Test\x00Password123!';
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);
        });

        it('should handle leading/trailing whitespace', async () => {
            const passwords = [
                '  Password123!  ',
                '\nPassword123!\n',
                '\tPassword123!\t',
                ' Password 123! '
            ];

            for (const password of passwords) {
                const hash = await PasswordService.hash(password);
                const result = await PasswordService.compare(password, hash);
                expect(result).toBe(true);

                // Verify whitespace is significant (not trimmed)
                const trimmed = password.trim();
                if (trimmed !== password) {
                    const resultTrimmed = await PasswordService.compare(trimmed, hash);
                    expect(resultTrimmed).toBe(false);
                }
            }
        });

        it('should differentiate between similar looking characters', async () => {
            const similarPairs = [
                ['0', 'O'], // Zero vs O
                ['1', 'l'], // One vs lowercase L
                ['1', 'I'], // One vs uppercase i
                ['S', '5'], // S vs 5
                [' ', ''], // Space vs empty
            ];

            for (const [char1, char2] of similarPairs) {
                const password1 = `Password${char1}123!`;
                const password2 = `Password${char2}123!`;

                const hash = await PasswordService.hash(password1);
                const result1 = await PasswordService.compare(password1, hash);
                const result2 = await PasswordService.compare(password2, hash);

                expect(result1).toBe(true);
                expect(result2).toBe(false);
            }
        });
    });

    describe('Malformed Hash Handling', () => {
        it('should reject incomplete bcrypt hash', async () => {
            const invalidHashes = [
                '$2b$10$',
                '$2b$10',
                '$2b$',
                '$2b',
                '$'
            ];

            for (const invalidHash of invalidHashes) {
                const result = await PasswordService.compare('password', invalidHash);
                expect(result).toBe(false);
            }
        });

        it('should reject hash with wrong algorithm identifier', async () => {
            const invalidHashes = [
                '$1$md5hash', // MD5
                '$5$sha256hash', // SHA-256
                '$6$sha512hash', // SHA-512
                '$argon2$argonhash' // Argon2
            ];

            for (const invalidHash of invalidHashes) {
                const result = await PasswordService.compare('password', invalidHash);
                expect(result).toBe(false);
            }
        });

        it('should reject plaintext "hashes"', async () => {
            const plaintextHashes = [
                'plaintext-password',
                'admin',
                '12345',
                'password123'
            ];

            for (const plaintextHash of plaintextHashes) {
                const result = await PasswordService.compare(plaintextHash, plaintextHash);
                expect(result).toBe(false);
            }
        });

        it('should handle base64 encoded strings as invalid hash', async () => {
            const base64Hash = Buffer.from('password').toString('base64');
            const result = await PasswordService.compare('password', base64Hash);
            expect(result).toBe(false);
        });

        it('should handle hex encoded strings as invalid hash', async () => {
            const hexHash = Buffer.from('password').toString('hex');
            const result = await PasswordService.compare('password', hexHash);
            expect(result).toBe(false);
        });
    });

    describe('Injection Attack Prevention', () => {
        it('should handle SQL injection attempts safely', async () => {
            const sqlInjections = [
                "' OR '1'='1",
                "admin'--",
                "admin' OR '1'='1' --",
                "'; DROP TABLE users;--"
            ];

            for (const injection of sqlInjections) {
                const hash = await PasswordService.hash(injection);
                expect(hash).toBeDefined();

                const result = await PasswordService.compare(injection, hash);
                expect(result).toBe(true);
            }
        });

        it('should handle command injection attempts safely', async () => {
            const commandInjections = [
                '$(rm -rf /)',
                '`whoami`',
                '| cat /etc/passwd',
                '; ls -la'
            ];

            for (const injection of commandInjections) {
                const hash = await PasswordService.hash(injection);
                expect(hash).toBeDefined();

                const result = await PasswordService.compare(injection, hash);
                expect(result).toBe(true);
            }
        });

        it('should handle path traversal attempts safely', async () => {
            const pathTraversals = [
                '../../../etc/passwd',
                '..\\..\\..\\windows\\system32',
                '/etc/shadow',
                'C:\\Windows\\System32'
            ];

            for (const path of pathTraversals) {
                const hash = await PasswordService.hash(path);
                expect(hash).toBeDefined();

                const result = await PasswordService.compare(path, hash);
                expect(result).toBe(true);
            }
        });

        it('should handle XSS attempts safely', async () => {
            const xssAttempts = [
                '<script>alert("xss")</script>',
                '<img src=x onerror=alert(1)>',
                'javascript:alert(1)',
                '<svg onload=alert(1)>'
            ];

            for (const xss of xssAttempts) {
                const hash = await PasswordService.hash(xss);
                expect(hash).toBeDefined();

                const result = await PasswordService.compare(xss, hash);
                expect(result).toBe(true);
            }
        });
    });

    describe('Boundary Conditions', () => {
        it('should handle repeated characters', async () => {
            const passwords = [
                'A'.repeat(50),
                '1'.repeat(50),
                '!'.repeat(50),
                'aAaAaA'.repeat(10)
            ];

            for (const password of passwords) {
                const hash = await PasswordService.hash(password);
                const result = await PasswordService.compare(password, hash);
                expect(result).toBe(true);
            }
        });

        it('should handle mixed case variations', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            const variations = [
                'testpassword123!',
                'TESTPASSWORD123!',
                'TestPassword123!',
                'tESTpASSWORD123!'
            ];

            for (const variation of variations) {
                const result = await PasswordService.compare(variation, hash);
                if (variation === password) {
                    expect(result).toBe(true);
                } else {
                    expect(result).toBe(false);
                }
            }
        });

        it('should handle passwords with only spaces', async () => {
            const password = '    '; // 4 spaces
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);

            // 3 spaces should not match
            const resultDifferent = await PasswordService.compare('   ', hash);
            expect(resultDifferent).toBe(false);
        });
    });

    describe('Performance Edge Cases', () => {
        it('should handle rapid sequential hashing', async () => {
            const password = 'TestPassword123!';
            const iterations = 10;

            const hashes: string[] = [];
            for (let i = 0; i < iterations; i++) {
                const hash = await PasswordService.hash(password);
                hashes.push(hash);
            }

            expect(hashes.length).toBe(iterations);
            expect(new Set(hashes).size).toBe(iterations); // All unique
        });

        it('should handle rapid sequential comparing', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            const results = [];
            for (let i = 0; i < 10; i++) {
                const result = await PasswordService.compare(password, hash);
                results.push(result);
            }

            expect(results.every(r => r === true)).toBe(true);
        });
    });
});
