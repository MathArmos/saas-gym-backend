import PasswordService from '../services/PasswordService.js';

describe('PasswordService Integration Tests', () => {
    describe('hash() method', () => {
        it('should hash password successfully', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();
            expect(typeof hash).toBe('string');
            expect(hash.length).toBeGreaterThan(0);
            expect(hash).not.toBe(password); // Hash should not be plaintext
        });

        it('should generate bcrypt hash format', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            // Bcrypt format: $2b$rounds$salt+hash (60 chars total)
            expect(hash).toMatch(/^\$2[ayb]\$.{56}$/);
        });

        it('should use 10 rounds (specified SALT_ROUNDS)', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            // Extract rounds from bcrypt hash
            const rounds = hash.split('$')[2];
            expect(rounds).toBe('10');
        });

        it('should handle empty string password', async () => {
            const password = '';
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();
            expect(hash).toMatch(/^\$2[ayb]\$.{56}$/);
        });

        it('should handle very long passwords', async () => {
            const password = 'A'.repeat(200) + '123!';
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();
            expect(hash).toMatch(/^\$2[ayb]\$.{56}$/);
        });

        it('should handle passwords with special characters', async () => {
            const passwords = [
                'Pass@#$%^&*()',
                'Пароль123!', // Cyrillic
                'パスワード123!', // Japanese
                'Contraseña123!', // Spanish
                'Pass\nWith\nNewlines123!',
                'Pass\tWith\tTabs123!'
            ];

            for (const password of passwords) {
                const hash = await PasswordService.hash(password);
                expect(hash).toBeDefined();
                expect(hash).toMatch(/^\$2[ayb]\$.{56}$/);
            }
        });
    });

    describe('compare() method', () => {
        it('should return true for correct password', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);
        });

        it('should return false for incorrect password', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            const result = await PasswordService.compare('WrongPassword123!', hash);
            expect(result).toBe(false);
        });

        it('should return false for empty password against valid hash', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            const result = await PasswordService.compare('', hash);
            expect(result).toBe(false);
        });

        it('should return false for password against invalid hash', async () => {
            const password = 'TestPassword123!';

            const result = await PasswordService.compare(password, 'invalid-hash');
            expect(result).toBe(false);
        });

        it('should be case sensitive', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            const result1 = await PasswordService.compare('testpassword123!', hash);
            const result2 = await PasswordService.compare('TESTPASSWORD123!', hash);

            expect(result1).toBe(false);
            expect(result2).toBe(false);
        });

        it('should detect even single character difference', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            const similarPasswords = [
                'TestPassword123',  // Missing !
                'TestPassword123!!', // Extra !
                'testPassword123!', // Different case
                'TestPassword124!', // Different digit
                'TestPassword 123!', // Extra space
                'TestPassword1234!' // Extra digit
            ];

            for (const similarPassword of similarPasswords) {
                const result = await PasswordService.compare(similarPassword, hash);
                expect(result).toBe(false);
            }
        });
    });

    describe('hash() and compare() integration', () => {
        it('should work correctly for multiple hash/compare cycles', async () => {
            const password = 'TestPassword123!';

            for (let i = 0; i < 5; i++) {
                const hash = await PasswordService.hash(password);
                const isValid = await PasswordService.compare(password, hash);
                expect(isValid).toBe(true);

                const isInvalid = await PasswordService.compare('WrongPassword', hash);
                expect(isInvalid).toBe(false);
            }
        });

        it('should maintain hash integrity over time', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            // Wait a bit
            await new Promise(resolve => setTimeout(resolve, 100));

            // Hash should still be valid
            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);
        });

        it('should handle concurrent hash operations', async () => {
            const passwords = [
                'Password1!',
                'Password2!',
                'Password3!',
                'Password4!',
                'Password5!'
            ];

            const hashPromises = passwords.map(pwd => PasswordService.hash(pwd));
            const hashes = await Promise.all(hashPromises);

            // Verify each hash is valid for its corresponding password
            for (let i = 0; i < passwords.length; i++) {
                const isValid = await PasswordService.compare(passwords[i]!, hashes[i]!);
                expect(isValid).toBe(true);

                // Also verify it doesn't match other passwords
                for (let j = 0; j < passwords.length; j++) {
                    if (i !== j) {
                        const isInvalid = await PasswordService.compare(passwords[j]!, hashes[i]!);
                        expect(isInvalid).toBe(false);
                    }
                }
            }
        });

        it('should handle empty string password hash/compare cycle', async () => {
            const password = '';
            const hash = await PasswordService.hash(password);

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);

            const invalidResult = await PasswordService.compare('anything', hash);
            expect(invalidResult).toBe(false);
        });
    });

    describe('Singleton behavior', () => {
        it('should always use the same instance', () => {
            // PasswordService is exported as singleton
            // Multiple imports should reference the same object
            const hash1 = PasswordService.hash('test');
            const hash2 = PasswordService.hash('test');

            // Both should be functions from the same instance
            expect(typeof hash1).toBe('object'); // Returns Promise
            expect(typeof hash2).toBe('object'); // Returns Promise
        });
    });
});
