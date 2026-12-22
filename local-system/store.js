import { randomBytes } from 'node:crypto';
import { getLocalDatabase } from './database.js';

const SERVER_ID = 'local';

function cleanPhone(number) {
  let phone = String(number || '').replace(/\D/g, '');
  if (phone.startsWith('0')) phone = phone.slice(1);
  return phone;
}

function validPhone(number) {
  const phone = cleanPhone(number);
  if (!/^[0-9]{8,15}$/.test(phone)) {
    throw new Error('Invalid phone number');
  }
  return phone;
}

function transaction(db, callback) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = callback();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function claimLocalNumber(number, leaseSeconds = 180) {
  const phone = validPhone(number);
  const db = getLocalDatabase();
  const now = Date.now();
  const token = randomBytes(24).toString('hex');

  return transaction(db, () => {
    const current = db.prepare(
      'SELECT * FROM phone_leases WHERE phone = ?'
    ).get(phone);

    if (current && current.expires_at > now) {
      console.error('[LEASE-DB CONFLICT]', {
        pid: process.pid,
        phone,
        serverId: current.server_id,
        expiresAt: current.expires_at,
        remainingMs: current.expires_at - now
      });
      return {
        claimed: false,
        assignment: {
          server_id: current.server_id,
          lease_token: current.lease_token
        }
      };
    }

    db.prepare(`
      INSERT INTO phone_leases
        (phone, server_id, lease_token, expires_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(phone) DO UPDATE SET
        server_id = excluded.server_id,
        lease_token = excluded.lease_token,
        expires_at = excluded.expires_at,
        updated_at = excluded.updated_at
    `).run(
      phone, SERVER_ID, token,
      now + leaseSeconds * 1000, now, now
    );

    return {
      claimed: true,
      assignment: {
        server_id: SERVER_ID,
        lease_token: token
      }
    };
  });
}

export function renewLocalNumber(number, serverId, token, leaseSeconds = 180) {
  const phone = validPhone(number);
  const now = Date.now();

  const result = getLocalDatabase().prepare(`
    UPDATE phone_leases
    SET expires_at = ?, updated_at = ?
    WHERE phone = ? AND server_id = ? AND lease_token = ?
      AND expires_at > ?
  `).run(
    now + leaseSeconds * 1000, now,
    phone, serverId, token, now
  );

  return { renewed: Number(result.changes) === 1 };
}

export function releaseLocalNumber(number, serverId, token) {
  const phone = validPhone(number);

  const result = getLocalDatabase().prepare(`
    DELETE FROM phone_leases
    WHERE phone = ? AND server_id = ? AND lease_token = ?
  `).run(phone, serverId, token);

  return Number(result.changes) === 1;
}

export function refreshExistingLocalPhoneOwnerLease(
  number, serverId, leaseToken
) {
  const phone = validPhone(number);

  if (serverId !== SERVER_ID || !leaseToken) {
    throw new Error('Invalid local lease ownership details');
  }

  const db = getLocalDatabase();

  return transaction(db, () => {
    const now = Date.now();

    const lease = db.prepare(`
      SELECT phone FROM phone_leases
      WHERE phone = ? AND server_id = ? AND lease_token = ?
        AND expires_at > ?
    `).get(phone, serverId, leaseToken, now);

    if (!lease) {
      throw new Error('Valid local phone lease not found');
    }

    const owner = db.prepare(
      'SELECT * FROM phone_owners WHERE phone = ?'
    ).get(phone);

    if (!owner) {
      return { exists: false, refreshed: false };
    }

    if (
      !['telegram', 'web'].includes(owner.owner_type) ||
      !owner.owner_id ||
      owner.server_id !== serverId
    ) {
      throw new Error('Existing phone owner is not valid for this local server');
    }

    const result = db.prepare(`
      UPDATE phone_owners
      SET lease_token = ?, updated_at = ?
      WHERE phone = ? AND owner_type = ? AND owner_id = ?
        AND server_id = ? AND lease_token = ?
    `).run(
      leaseToken, now, phone,
      owner.owner_type, owner.owner_id,
      owner.server_id, owner.lease_token
    );

    if (Number(result.changes) !== 1) {
      throw new Error('Existing phone owner lease refresh failed');
    }

    return {
      exists: true,
      refreshed: true,
      owner: getLocalPhoneOwner(phone)
    };
  });
}

export function getLocalPhoneOwner(number) {
  const phone = validPhone(number);
  return getLocalDatabase().prepare(
    'SELECT * FROM phone_owners WHERE phone = ?'
  ).get(phone) || null;
}

export function registerLocalPhoneOwner(
  number, ownerType, ownerId, leaseToken, serverId = SERVER_ID
) {
  const phone = validPhone(number);
  const type = String(ownerType || '');
  const id = String(ownerId || '');

  if (!['telegram', 'web'].includes(type) || !id || !leaseToken) {
    throw new Error('Invalid phone ownership details');
  }

  const db = getLocalDatabase();

  return transaction(db, () => {
    const lease = db.prepare(`
      SELECT * FROM phone_leases
      WHERE phone = ? AND server_id = ? AND lease_token = ?
        AND expires_at > ?
    `).get(phone, serverId, leaseToken, Date.now());

    if (!lease) throw new Error('Valid local phone lease not found');

    const current = db.prepare(
      'SELECT * FROM phone_owners WHERE phone = ?'
    ).get(phone);

    if (current) {
      if (
        current.owner_type !== type ||
        current.owner_id !== id ||
        current.server_id !== serverId
      ) {
        throw new Error('Phone is already owned by another user');
      }

      const now = Date.now();
      db.prepare(`
        UPDATE phone_owners
        SET lease_token = ?, state = 'online', updated_at = ?
        WHERE phone = ? AND owner_type = ? AND owner_id = ? AND server_id = ?
      `).run(leaseToken, now, phone, type, id, serverId);

      return getLocalPhoneOwner(phone);
    }

    const now = Date.now();
    db.prepare(`
      INSERT INTO phone_owners
        (phone, owner_type, owner_id, server_id, lease_token, state, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'online', ?, ?)
    `).run(phone, type, id, serverId, leaseToken, now, now);

    return getLocalPhoneOwner(phone);
  });
}

export function updateLocalPhoneState(number, serverId, token, state) {
  const phone = validPhone(number);
  const allowed = ['online', 'offline', 'disconnected', 'interrupted', 'logged_out'];

  if (!allowed.includes(state)) {
    throw new Error('Invalid phone state');
  }

  const result = getLocalDatabase().prepare(`
    UPDATE phone_owners
    SET state = ?, updated_at = ?
    WHERE phone = ? AND server_id = ? AND lease_token = ?
  `).run(state, Date.now(), phone, serverId, token);

  return Number(result.changes) === 1;
}

export function permanentlyRemoveLocalPhone(
  number, ownerType, ownerId, leaseToken, serverId = SERVER_ID
) {
  const phone = validPhone(number);
  const db = getLocalDatabase();

  return transaction(db, () => {
    const owner = db.prepare(`
      SELECT * FROM phone_owners
      WHERE phone = ? AND owner_type = ? AND owner_id = ?
        AND lease_token = ? AND server_id = ?
    `).get(phone, ownerType, String(ownerId), leaseToken, serverId);

    if (!owner) return false;

    const ownerRemoval = db.prepare(
      'DELETE FROM phone_owners WHERE phone = ?'
    ).run(phone);

    if (Number(ownerRemoval.changes) !== 1) {
      throw new Error('PHONE_OWNER_REMOVAL_FAILED');
    }

    const leaseRemoval = db.prepare(`
      DELETE FROM phone_leases
      WHERE phone = ? AND server_id = ? AND lease_token = ?
    `).run(phone, serverId, leaseToken);

    // The WhatsApp logout handler may already have released this lease.
    // The exact ownership record above remains the required authority.

    return true;
  });
}

export function getLocalPhoneSummary() {
  const rows = getLocalDatabase().prepare(`
    SELECT owner.phone,
      CASE
        WHEN owner.state = 'online' AND EXISTS (
          SELECT 1 FROM phone_leases lease
          WHERE lease.phone = owner.phone
            AND lease.server_id = owner.server_id
            AND lease.lease_token = owner.lease_token
            AND lease.expires_at > ?
        ) THEN 'online'
        ELSE 'disconnected'
      END AS state
    FROM phone_owners owner
  `).all(Date.now());

  let total = rows.length;
  let connected = rows.filter(row => row.state === 'online').length;
  let disconnected = total - connected;

  const mainPhone = cleanPhone(global.mainBotNum || '');
  const mainAlreadyCounted = mainPhone &&
    rows.some(row => cleanPhone(row.phone) === mainPhone);

  if (mainPhone && !mainAlreadyCounted) {
    total++;
    if (global.mainBotConnected === true) connected++;
    else disconnected++;
  }

  return {
    total,
    connected,
    disconnected,
    serverReachable: true
  };
}

export { cleanPhone };

export function getLocalPhonesByOwner(ownerType, ownerId) {
  const type = String(ownerType ?? '').trim().toLowerCase();
  const id = String(ownerId ?? '').trim();

  if (!['telegram', 'web'].includes(type) || !id) return [];

  return getLocalDatabase().prepare(`
    SELECT phone, state
    FROM phone_owners
    WHERE owner_type = ? AND owner_id = ?
    ORDER BY created_at ASC
  `).all(type, id).map(row => ({
    phone: row.phone,
    state: row.state
  }));
}
