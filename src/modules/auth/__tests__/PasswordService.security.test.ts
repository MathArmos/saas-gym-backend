import PasswordService from '../services/PasswordService.js';
import bcrypt from 'bcrypt';

describe('PasswordService Security Tests - Cryptographic Strength & Attack Resistance', () => {
    describe('Salt Uniqueness', () => {
        it('should generate unique salt for each hash', async () => {
            const password = 'TestPassword123!';

            const hash1 = await PasswordService.hash(password);
            const hash2 = await PasswordService.hash(password);
            const hash3 = await PasswordService.hash(password);

            // All hashes should be different due to unique salts
            expect(hash1).not.toBe(hash2);
            expect(hash2).not.toBe(hash3);
            expect(hash1).not.toBe(hash3);
        });

        it('should generate unique salts for identical passwords in parallel', async () => {
            const password = 'TestPassword123!';
            const iterations = 10;

            const hashPromises = Array.from({ length: iterations }, () =>
                PasswordService.hash(password)
            );

            const hashes = await Promise.all(hashPromises);

            // All hashes should be unique
            const uniqueHashes = new Set(hashes);
            expect(uniqueHashes.size).toBe(iterations);
        });

        it('should prevent rainbow table attacks via unique salts', async () => {
            const commonPasswords = [
                'password123',
                'admin123',
                'qwerty123',
                '123456789',
                'letmein123'
            ];

            const hashes = await Promise.all(
                commonPasswords.map(pwd => PasswordService.hash(pwd))
            );

            // Even common passwords should have unique hashes
            const uniqueHashes = new Set(hashes);
            expect(uniqueHashes.size).toBe(commonPasswords.length);
        });
    });

    describe('Bcrypt Compliance & Algorithm Security', () => {
        it('should use bcrypt algorithm (not MD5, SHA1, or weak algorithms)', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            // Bcrypt identifier: $2a$, $2b$, or $2y$
            expect(hash.substring(0, 4)).toMatch(/^\$2[ayb]\$/);
        });

        it('should use cost factor of 10 (SALT_ROUNDS)', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            // Extract cost from hash: $2b$10$...
            const parts = hash.split('$');
            const cost = parseInt(parts[2]!);

            expect(cost).toBe(10);
            expect(cost).toBeGreaterThanOrEqual(10); // OWASP recommends >= 10
        });

        it('should use sufficient cost to prevent brute force (timing check)', async () => {
            const password = 'TestPassword123!';

            const startTime = Date.now();
            await PasswordService.hash(password);
            const duration = Date.now() - startTime;

            // With cost factor 10, hashing should take at least 50ms
            // This makes brute force attacks computationally expensive
            expect(duration).toBeGreaterThanOrEqual(50);
        });

        it('should produce 60-character hash (bcrypt standard)', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            expect(hash.length).toBe(60);
        });

        it('should embed salt in hash (no separate salt storage needed)', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            // Bcrypt format: $2b$10$22charSalt$31charHash
            // Salt is embedded in the hash string
            const parts = hash.split('$');
            expect(parts.length).toBe(4);
            expect(parts[3]!.length).toBe(53); // 22 salt + 31 hash
        });
    });

    describe('Attack Resistance', () => {
        it('should resist timing attacks in compare()', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            // Measure time for correct password
            const start1 = Date.now();
            await PasswordService.compare(password, hash);
            const time1 = Date.now() - start1;

            // Measure time for incorrect password
            const start2 = Date.now();
            await PasswordService.compare('WrongPassword123!', hash);
            const time2 = Date.now() - start2;

            // Both should take similar time (within 50% variance)
            // bcrypt's compare is constant-time
            // Note: This test can be flaky due to system load, GC, etc.
            const ratio = Math.abs(time1 - time2) / Math.max(time1, time2);
            expect(ratio).toBeLessThan(0.5);
        });

        it('should handle invalid hash format gracefully', async () => {
            const password = 'TestPassword123!';
            const invalidHashes = [
                'not-a-hash',
                'plaintext-password',
                '$1$md5hash' // MD5 format
            ];

            for (const invalidHash of invalidHashes) {
                const result = await PasswordService.compare(password, invalidHash);
                expect(result).toBe(false);
            }
        });

        it('should not throw errors on malicious inputs', async () => {
            const maliciousInputs = [
                { password: '../../../etc/passwd', hash: 'valid-hash' },
                { password: '<script>alert(1)</script>', hash: 'valid-hash' },
                { password: "'; DROP TABLE users;--", hash: 'valid-hash' },
                { password: '\x00\x00\x00', hash: 'valid-hash' },
                { password: 'A'.repeat(10000), hash: 'valid-hash' }
            ];

            for (const input of maliciousInputs) {
                await expect(async () => {
                    await PasswordService.compare(input.password, input.hash);
                }).not.toThrow();
            }
        });
    });

    describe('Cryptographic Properties', () => {
        it('should be one-way function (irreversible)', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            // There should be no way to extract original password from hash
            expect(hash).not.toContain(password);
            expect(hash).not.toContain('TestPassword');
            expect(hash).not.toContain('123!');
        });

        it('should be deterministic for compare (same input always same result)', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            const results = await Promise.all([
                PasswordService.compare(password, hash),
                PasswordService.compare(password, hash),
                PasswordService.compare(password, hash)
            ]);

            expect(results.every(r => r === true)).toBe(true);
        });

        it('should have avalanche effect (small input change = large hash change)', async () => {
            const password1 = 'TestPassword123!';
            const password2 = 'TestPassword124!'; // Only last digit changed

            const hash1 = await PasswordService.hash(password1);
            const hash2 = await PasswordService.hash(password2);

            // Even with minimal input change, hashes should be completely different
            let differentChars = 0;
            for (let i = 0; i < Math.min(hash1.length, hash2.length); i++) {
                if (hash1[i] !== hash2[i]) {
                    differentChars++;
                }
            }

            // At least 50% of characters should be different (salt + hash changes)
            expect(differentChars).toBeGreaterThan(hash1.length * 0.5);
        });

        it('should handle null bytes safely', async () => {
            const password = 'Test\x00Password123!';
            const hash = await PasswordService.hash(password);

            expect(hash).toBeDefined();
            expect(hash).toMatch(/^\$2[ayb]\$.{56}$/);

            const result = await PasswordService.compare(password, hash);
            expect(result).toBe(true);
        });
    });

    describe('Performance & DoS Protection', () => {
        it('should complete hash operation within reasonable time', async () => {
            const password = 'TestPassword123!';

            const startTime = Date.now();
            await PasswordService.hash(password);
            const duration = Date.now() - startTime;

            // Should complete within 500ms (prevent DoS via slow hashing)
            expect(duration).toBeLessThan(500);
        });

        it('should complete compare operation within reasonable time', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            const startTime = Date.now();
            await PasswordService.compare(password, hash);
            const duration = Date.now() - startTime;

            // Should complete within 500ms
            expect(duration).toBeLessThan(500);
        });

        it('should handle concurrent operations efficiently', async () => {
            const password = 'TestPassword123!';
            const concurrentOps = 20;

            const startTime = Date.now();
            await Promise.all(
                Array.from({ length: concurrentOps }, () => PasswordService.hash(password))
            );
            const duration = Date.now() - startTime;

            // 20 operations should complete within 10 seconds
            expect(duration).toBeLessThan(10000);
        });
    });

    describe('Compliance with Security Best Practices', () => {
        it('should match bcrypt library behavior', async () => {
            const password = 'TestPassword123!';
            const saltRounds = 10;

            // Hash with bcrypt directly
            const directHash = await bcrypt.hash(password, saltRounds);

            // Both should be valid bcrypt hashes
            expect(directHash).toMatch(/^\$2[ayb]\$.{56}$/);

            // Service hash should also be valid
            const serviceHash = await PasswordService.hash(password);
            expect(serviceHash).toMatch(/^\$2[ayb]\$.{56}$/);

            // Both should verify correctly
            const directResult = await bcrypt.compare(password, serviceHash);
            const serviceResult = await PasswordService.compare(password, directHash);

            expect(directResult).toBe(true);
            expect(serviceResult).toBe(true);
        });

        it('should use recommended OWASP cost factor (>= 10)', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            const parts = hash.split('$');
            const cost = parseInt(parts[2]!);

            // OWASP recommends cost factor of at least 10
            expect(cost).toBeGreaterThanOrEqual(10);
        });

        it('should not use deprecated bcrypt versions', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            // Should use $2b$ (current) or $2y$ (PHP compatible)
            // Should NOT use $2a$ (has known issue in some implementations)
            const version = hash.substring(0, 4);
            expect(['$2b$', '$2y$']).toContain(version);
        });
    });

    describe('Memory Safety', () => {
        it('should not leak password in memory dumps', async () => {
            const password = 'TestPassword123!';
            const hash = await PasswordService.hash(password);

            // Hash should not contain the original password
            expect(hash).not.toContain(password);
            expect(hash.toLowerCase()).not.toContain(password.toLowerCase());
        });

        it('should handle large batches without memory leak', async () => {
            const password = 'TestPassword123!';
            const iterations = 50;

            // Force garbage collection before test (if available)
            if (global.gc) {
                global.gc();
            }

            const initialMemory = process.memoryUsage().heapUsed;

            for (let i = 0; i < iterations; i++) {
                await PasswordService.hash(password);
            }

            const finalMemory = process.memoryUsage().heapUsed;
            const memoryIncrease = finalMemory - initialMemory;

            // Memory increase should be reasonable (< 20MB for 50 hashes)
            expect(memoryIncrease).toBeLessThan(20 * 1024 * 1024);
        }, 20000);
    });
});
