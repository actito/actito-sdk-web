import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { withExclusiveLock } from '~/internal/locks';

describe('test withExclusiveLock', () => {
  const originalLocks = Object.getOwnPropertyDescriptor(navigator, 'locks');

  afterEach(() => {
    if (originalLocks) {
      Object.defineProperty(navigator, 'locks', originalLocks);
    } else {
      delete (navigator as { locks?: unknown }).locks;
    }
  });

  test('when the Web Locks API is available, it runs the callback holding an exclusive lock', async () => {
    const request = jest.fn(
      async (_name: string, _options: LockOptions, callback: () => Promise<unknown>) => callback(),
    );
    Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true });

    await expect(withExclusiveLock('my-lock', async () => 'result')).resolves.toBe('result');
    expect(request).toHaveBeenCalledWith('my-lock', { mode: 'exclusive' }, expect.any(Function));
  });

  test('when the callback fails with an error, it rejects with that error', async () => {
    const request = jest.fn(
      async (_name: string, _options: LockOptions, callback: () => Promise<unknown>) => callback(),
    );
    Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true });
    const error = new Error('failed');

    await expect(
      withExclusiveLock('my-lock', async () => {
        throw error;
      }),
    ).rejects.toBe(error);
  });

  test('when the browser refuses the lock, it runs the callback without a lock', async () => {
    const request = jest.fn(async () => {
      throw new DOMException('Access denied', 'SecurityError');
    });
    Object.defineProperty(navigator, 'locks', { value: { request }, configurable: true });

    await expect(withExclusiveLock('my-lock', async () => 'result')).resolves.toBe('result');
  });

  test('when the Web Locks API is not available, it runs the callback without a lock', async () => {
    Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true });

    await expect(withExclusiveLock('my-lock', async () => 'result')).resolves.toBe('result');
  });
});
