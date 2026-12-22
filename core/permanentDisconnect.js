import {
  getLocalPhoneOwner,
  permanentlyRemoveLocalPhone
} from '../local-system/store.js'

import {
  getPhoneLease,
  forgetPhoneLease
} from './phoneLease.js'

import {
  cleanPhone,
  stopSessionForPermanentDisconnect,
  allowPermanentDisconnectSession
} from '../whatsapp/pairManager.js'

import {
  hasPhoneQuarantine,
  quarantinePhoneFiles,
  restorePhoneQuarantine,
  finalizePhoneQuarantine
} from './permanentDisconnectStorage.js'

function sameOwner(current, expected) {
  if (!current) return false

  return (
    String(current.owner_type) === String(expected.owner_type) &&
    String(current.owner_id) === String(expected.owner_id) &&
    String(current.server_id) === String(expected.server_id) &&
    String(current.lease_token) === String(expected.lease_token)
  )
}

function clearLocalReferences(phone) {
  global.subbots?.delete(phone)
  global.sessionMeta?.delete(phone)

  if (Array.isArray(global.subbotOwners)) {
    global.subbotOwners = global.subbotOwners.filter(
      item => cleanPhone(item) !== phone
    )
  }

  try {
    global.syncConnectedCount?.()
  } catch {}

  try {
    import('../lib/context.js').then(({ clearConfigCache }) => {
      clearConfigCache(`./database/prefix_${phone}.json`)
      clearConfigCache(`database/prefix_${phone}.json`)
    }).catch(() => {})
  } catch {}
}


// Worker-owned permanent disconnect using local SQLite.
export async function permanentlyDisconnectWorkerPhone(number, ownership) {
  const phone = cleanPhone(number);
  const expected = {
    owner_type: String(ownership?.owner_type || ''),
    owner_id: String(ownership?.owner_id || ''),
    server_id: String(ownership?.server_id || ''),
    lease_token: String(ownership?.lease_token || '')
  };

  if (!/^[0-9]{8,15}$/.test(phone)) throw new Error('Invalid phone number');
  if (!['telegram', 'web'].includes(expected.owner_type) ||
      !expected.owner_id || expected.server_id !== 'local' ||
      !expected.lease_token) {
    throw new Error('Invalid permanent disconnect ownership');
  }

  const lease = getPhoneLease(phone);
  if (!lease?.token || lease.token !== expected.lease_token) {
    throw new Error('PHONE_LEASE_NOT_AVAILABLE');
  }

  if (!sameOwner(getLocalPhoneOwner(phone), expected)) {
    throw new Error('PHONE_NOT_OWNED_BY_REQUESTER');
  }

  await stopSessionForPermanentDisconnect(phone);

  try {
    quarantinePhoneFiles(phone, expected);
  } catch (error) {
    try {
      if (hasPhoneQuarantine(phone)) {
        restorePhoneQuarantine(phone);
      }
      allowPermanentDisconnectSession(phone);
    } catch (restoreError) {
      throw new Error(`Quarantine recovery required: ${error.message}; ${restoreError.message}`);
    }
    throw error;
  }

  if (!sameOwner(getLocalPhoneOwner(phone), expected)) {
    throw new Error('Ownership changed during disconnect. Recovery files preserved.');
  }

  let removed = false;
  try {
    removed = permanentlyRemoveLocalPhone(
      phone, expected.owner_type, expected.owner_id,
      expected.lease_token, expected.server_id
    );
  } catch (error) {
    const current = getLocalPhoneOwner(phone);
    if (sameOwner(current, expected)) {
      try {
        restorePhoneQuarantine(phone);
        allowPermanentDisconnectSession(phone);
      } catch (restoreError) {
        throw new Error(`Recovery required: ${restoreError.message}`);
      }
    }
    throw error;
  }

  if (!removed && getLocalPhoneOwner(phone)) {
    throw new Error('Ownership could not be safely removed. Recovery files preserved.');
  }

  finalizePhoneQuarantine(phone, expected);
  forgetPhoneLease(phone, expected.lease_token);
  clearLocalReferences(phone);
  allowPermanentDisconnectSession(phone);
  return true;
}

export async function permanentlyDisconnectTelegramPhone(number, telegramUserId) {
  const phone = cleanPhone(number);
  const ownerId = String(telegramUserId || '');

  if (!/^[0-9]{8,15}$/.test(phone)) throw new Error('Invalid phone number');
  if (!ownerId) throw new Error('Missing Telegram user ID');

  const owner = getLocalPhoneOwner(phone);
  if (!owner) throw new Error('No local ownership record found for this phone');

  if (owner.owner_type !== 'telegram' || String(owner.owner_id) !== ownerId) {
    throw new Error('This phone is not owned by your Telegram account');
  }

  if (owner.server_id !== 'local' || !owner.lease_token) {
    throw new Error('Local ownership record is invalid');
  }

  const expected = {
    owner_type: 'telegram',
    owner_id: ownerId,
    server_id: 'local',
    lease_token: String(owner.lease_token)
  };


  await stopSessionForPermanentDisconnect(phone);

  try {
    quarantinePhoneFiles(phone, expected);
  } catch (error) {
    try {
      if (hasPhoneQuarantine(phone)) {
        restorePhoneQuarantine(phone);
      }
      allowPermanentDisconnectSession(phone);
    } catch (restoreError) {
      throw new Error(`Quarantine recovery required: ${error.message}; ${restoreError.message}`);
    }
    throw error;
  }

  if (!sameOwner(getLocalPhoneOwner(phone), expected)) {
    throw new Error('Ownership changed during disconnect. Recovery files preserved.');
  }

  let removed = false;
  try {
    removed = permanentlyRemoveLocalPhone(
      phone, 'telegram', ownerId, expected.lease_token, 'local'
    );
  } catch (error) {
    const current = getLocalPhoneOwner(phone);
    if (sameOwner(current, expected)) {
      try {
        restorePhoneQuarantine(phone);
        allowPermanentDisconnectSession(phone);
      } catch (restoreError) {
        throw new Error(`Recovery required: ${restoreError.message}`);
      }
    }
    throw error;
  }

  if (!removed && getLocalPhoneOwner(phone)) {
    throw new Error('Ownership could not be safely removed. Recovery files preserved.');
  }

  finalizePhoneQuarantine(phone, expected);
  forgetPhoneLease(phone, expected.lease_token);
  clearLocalReferences(phone);
  allowPermanentDisconnectSession(phone);
  return true;
}
