import {
  claimLocalNumber,
  renewLocalNumber,
  releaseLocalNumber,
  cleanPhone
} from '../local-system/store.js';

const LEASE_SECONDS = 180;
const RENEW_INTERVAL = 30000;

const leases = new Map();
const pendingClaims = new Map();
const releasing = new Set();

export function getPhoneLease(number) {
  return leases.get(cleanPhone(number)) || null;
}

export function forgetPhoneLease(number, expectedToken) {
  const phone = cleanPhone(number);
  if (!phone) return false;

  const lease = leases.get(phone);
  if (!lease) return false;

  if (expectedToken && lease.token !== expectedToken) {
    return false;
  }

  lease.released = true;
  if (lease.timer) {
    clearInterval(lease.timer);
    lease.timer = null;
  }

  if (leases.get(phone) === lease) {
    leases.delete(phone);
  }

  return true;
}

export async function ensurePhoneLease(number, options = {}) {
  const phone = cleanPhone(number);

  if (!phone || phone.length < 8 || phone.length > 15) {
    throw new Error('Invalid phone number for lease');
  }

  if (releasing.has(phone)) {
    throw new Error('Phone lease is currently being released');
  }

  const existing = leases.get(phone);
  if (existing && !existing.released && !existing.lost) {
    if (typeof options.onLost === 'function') {
      existing.onLost = options.onLost;
    }
    return existing;
  }

  const pending = pendingClaims.get(phone);
  if (pending) return pending;

  const claimPromise = (async () => {
    const claimStartedAt = Date.now();
    const result = claimLocalNumber(phone, LEASE_SECONDS);

    if (!result.claimed || !result.assignment?.lease_token) {
      const assignedServer = result.assignment?.server_id || 'another process';
      throw new Error(`Phone +${phone} is already assigned to ${assignedServer}`);
    }

    const lease = {
      phone,
      serverId: result.assignment.server_id,
      token: result.assignment.lease_token,
      expiresAt: claimStartedAt + LEASE_SECONDS * 1000,
      timer: null,
      busy: false,
      lost: false,
      released: false,
      onLost: options.onLost
    };

    leases.set(phone, lease);

    lease.timer = setInterval(async () => {
      if (lease.busy || lease.lost || lease.released) return;

      lease.busy = true;

      try {
        const renewalStartedAt = Date.now();
        const renewed = renewLocalNumber(
          phone,
          lease.serverId,
          lease.token,
          LEASE_SECONDS
        );

        if (lease.released) return;

        if (!renewed.renewed) {
          const error = new Error(
            'Phone lease is no longer owned by this server'
          );
          error.code = 'PHONE_LEASE_NOT_OWNED';
          throw error;
        }

        lease.expiresAt = renewalStartedAt + LEASE_SECONDS * 1000;
      } catch (error) {
        if (lease.released) return;

        if (error?.code !== 'PHONE_LEASE_NOT_OWNED') {
          if (Date.now() < lease.expiresAt - 10000) {
            console.error(
              '[LEASE] Renewal failed; will retry:',
              error?.message || String(error)
            );
            return;
          }

          error = new Error('Could not verify phone lease before expiry');
          error.code = 'PHONE_LEASE_UNVERIFIED';
        }

        lease.lost = true;

        if (lease.timer) {
          clearInterval(lease.timer);
          lease.timer = null;
        }

        if (leases.get(phone) === lease) {
          leases.delete(phone);
        }

        console.error(`[LEASE] Lost ownership of +${phone}:`, error.message);

        try {
          await lease.onLost?.(error);
        } catch (callbackError) {
          console.error(
            '[LEASE] Lost-lease callback failed:',
            callbackError.message
          );
        }
      } finally {
        lease.busy = false;
      }
    }, RENEW_INTERVAL);

    lease.timer.unref?.();

    console.log(`[LEASE] Phone +${phone} assigned to ${lease.serverId}`);
    return lease;
  })();

  pendingClaims.set(phone, claimPromise);

  try {
    return await claimPromise;
  } finally {
    if (pendingClaims.get(phone) === claimPromise) {
      pendingClaims.delete(phone);
    }
  }
}

export async function releasePhoneLease(number, expectedToken = null) {
  const phone = cleanPhone(number);
  if (!phone) return false;

  if (releasing.has(phone)) return false;
  releasing.add(phone);

  try {
    const pending = pendingClaims.get(phone);
    if (pending) {
      try {
        await pending;
      } catch {}
    }

    const lease = leases.get(phone);
    if (!lease) return false;
    if (expectedToken && lease.token !== expectedToken) return false;

    lease.released = true;

    if (lease.timer) {
      clearInterval(lease.timer);
      lease.timer = null;
    }

    if (leases.get(phone) === lease) {
      leases.delete(phone);
    }

    try {
      return releaseLocalNumber(phone, lease.serverId, lease.token);
    } catch (error) {
      console.error(
        `[LEASE] Release failed for +${phone}:`,
        error.message
      );
      return false;
    }
  } finally {
    releasing.delete(phone);
  }
}
