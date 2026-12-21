import { logger } from '~/logger';

/**
 * Runs the callback while holding an exclusive Web Lock with the given name.
 *
 * Web Locks are shared by every tab and worker of the same origin, so at most one callback per
 * lock name runs at a time across all of them. The browser releases the lock when the callback
 * settles, or when its tab is closed.
 *
 * When the lock cannot be used, because the browser lacks the Web Locks API or refuses it (in a
 * sandboxed iframe, for instance), the callback runs without a lock.
 */
export async function withExclusiveLock<T>(name: string, callback: () => Promise<T>): Promise<T> {
  if (typeof navigator === 'undefined' || !navigator.locks) {
    logger.debug(`The Web Locks API is not available. Running '${name}' without a lock.`);
    return callback();
  }

  let granted = false;

  try {
    return await navigator.locks.request(name, { mode: 'exclusive' }, () => {
      granted = true;
      return callback();
    });
  } catch (e) {
    // An error from the callback itself belongs to the caller.
    if (granted) throw e;

    logger.warning(`Unable to acquire the '${name}' lock. Running without it.`, e);
    return callback();
  }
}
