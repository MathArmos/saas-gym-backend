interface RetryOptions {
  maxRetries: number;
  delays: number[];
}

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = { maxRetries: 3, delays: [0, 2000, 8000] }
): Promise<T> {
  for (let i = 0; i < options.maxRetries; i++) {
    try {
      if (i > 0) {
        const delay = options.delays[i] || 0;
        await sleep(delay);
      }
      return await fn();
    } catch (error) {
      if (i === options.maxRetries - 1) {
        throw error;
      }
    }
  }
  throw new Error('Retry failed');
}
