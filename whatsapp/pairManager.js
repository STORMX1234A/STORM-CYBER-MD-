import fs from 'fs'
import path from 'path'
import {
  DisconnectReason,
  fetchLatestBaileysVersion,
  Browsers
} from '@whiskeysockets/baileys'
import { createWhatsAppSocket } from '../core/whatsappEngine.js'
import { stormWrap } from '../core/stormStyle.js'
import {
  ensurePhoneLease,
  getPhoneLease,
  releasePhoneLease
} from '../core/phoneLease.js'
import {
  updateLocalPhoneState,
  getLocalPhoneOwner,
  refreshExistingLocalPhoneOwnerLease
} from '../local-system/store.js'

const SESSIONS_ROOT = path.join(process.cwd(), 'sessions')
if (!fs.existsSync(SESSIONS_ROOT)) fs.mkdirSync(SESSIONS_ROOT, { recursive: true })

export const activeSessions = new Map()
const _sessionStarts = new Map()
const _sessionCleanups = new Set()

async function updateCentralPhoneState(phone, state, lease = getPhoneLease(phone)) {
  if (!lease?.token || !lease?.serverId) return false;

  try {
    return updateLocalPhoneState(
      phone,
      lease.serverId,
      lease.token,
      state
    );
  } catch (error) {
    console.error(`[LOCAL] Could not update +${phone} to ${state}:`, error.message);
    return false;
  }
}


// Reset authentication ONLY after a confirmed WhatsApp logout.
// The old session folder is backed up before a fresh one is created.
export async function resetLoggedOutSession(phone) {
  phone = cleanPhone(phone)

  if (!phone || phone.length < 8 || phone.length > 15) {
    throw new Error('Invalid phone number')
  }

  if (isPermanentDisconnecting(phone)) {
    throw new Error('This phone is undergoing permanent disconnect')
  }

  if (_sessionCleanups.has(phone)) {
    throw new Error('Session cleanup is already running')
  }

  _sessionCleanups.add(phone)

  try {
    const pending = _sessionStarts.get(phone)
    if (pending) {
      try {
        await pending
      } catch {}
    }

    if (isPermanentDisconnecting(phone)) {
      throw new Error('This phone is undergoing permanent disconnect')
    }

    const sessionDir = path.join(SESSIONS_ROOT, phone)
    const marker = path.join(sessionDir, '.storm-logged-out.json')

    if (!fs.existsSync(marker)) return false

    const entry = activeSessions.get(phone)

    if (entry?.connected === true && entry?.sock?.user?.id) {
      try { fs.rmSync(marker, { force: true }) } catch {}
      return false
    }

    if (entry?.reconnectTimer) clearTimeout(entry.reconnectTimer)

    // Remove the entry before closing the socket to prevent reconnect handling.
    activeSessions.delete(phone)

    try {
      entry?.sock?.end?.()
    } catch {}

    const backupRoot = path.join(process.cwd(), 'session-backups')
    const backupDir = path.join(backupRoot, `${phone}-${Date.now()}`)

    fs.mkdirSync(backupRoot, { recursive: true })

    if (!fs.existsSync(sessionDir)) {
      throw new Error('Session folder is missing; refusing to reset')
    }

    // Backup must succeed before the old folder can be replaced.
    fs.cpSync(sessionDir, backupDir, {
      recursive: true,
      errorOnExist: true
    })

    fs.rmSync(sessionDir, { recursive: true, force: true })
    fs.mkdirSync(sessionDir, { recursive: true })

    console.log(
      `[${phone}] Confirmed logout: old session backed up to ${backupDir}`
    )

    return true
  } finally {
    _sessionCleanups.delete(phone)
  }
}

let _baileysVersion = null
async function getBaileysVersion() {
  if (_baileysVersion) return _baileysVersion
  try {
    const { version } = await fetchLatestBaileysVersion()
    _baileysVersion = version
    return version
  } catch {
    _baileysVersion = [2, 3000, 1023223821]
    return _baileysVersion
  }
}

const digits = (s) => String(s || '').replace(/[^0-9]/g, '')
export function cleanPhone(phone) {
  let n = digits(phone)
  if (n.startsWith('0')) n = n.slice(1)
  return n
}

// Blocks this phone from starting or reconnecting during permanent disconnect.
const permanentDisconnecting = new Set()

export function isPermanentDisconnecting(number) {
  return permanentDisconnecting.has(cleanPhone(number))
}

export function allowPermanentDisconnectSession(number) {
  permanentDisconnecting.delete(cleanPhone(number))
}

export async function stopSessionForPermanentDisconnect(number) {
  const phone = cleanPhone(number)

  if (!phone || phone.length < 8 || phone.length > 15) {
    throw new Error('Invalid phone number')
  }

  if (_sessionCleanups.has(phone)) {
    throw new Error('This phone is already undergoing session cleanup')
  }

  permanentDisconnecting.add(phone)

  const pending = _sessionStarts.get(phone)
  if (pending) {
    try { await pending } catch {}
  }

  const session = activeSessions.get(phone)
  const sessionDir = path.join(SESSIONS_ROOT, phone)
  const marker = path.join(sessionDir, '.storm-logged-out.json')

  if (session?.reconnectTimer) clearTimeout(session.reconnectTimer)

  if (session?.sock?._presenceInterval) {
    clearInterval(session.sock._presenceInterval)
  }

  if (session?.sock?._pairingExpiryTimer) {
    clearTimeout(session.sock._pairingExpiryTimer)
  }

  const sock = session?.sock

  // An existing marker means WhatsApp already confirmed this account logout.
  if (!sock) {
    if (!fs.existsSync(marker)) {
      throw new Error('WhatsApp logout cannot be confirmed: no active socket')
    }

    activeSessions.delete(phone)
    return true
  }

  if (typeof sock.logout !== 'function') {
    throw new Error('WhatsApp socket does not support logout')
  }

  // Remove an old marker so only this logout attempt can confirm success.
  try {
    fs.rmSync(marker, { force: true })
  } catch (error) {
    throw new Error(`Could not prepare logout confirmation: ${error.message}`)
  }

  // Keep the session in activeSessions so the existing close handler
  // can recognise the socket and record WhatsApp's confirmed logout.
  await sock.logout()

  const deadline = Date.now() + 15000

  while (Date.now() < deadline) {
    let confirmed = false

    try {
      const data = JSON.parse(fs.readFileSync(marker, 'utf8'))
      const current = activeSessions.get(phone)

      confirmed =
        data.phone === phone &&
        current?.loggedOut === true &&
        current?._closingSocket === sock
    } catch {}

    if (confirmed) {
      const current = activeSessions.get(phone)
      if (current?._closingSocket === sock) {
        activeSessions.delete(phone)
      }
      return true
    }

    await new Promise(resolve => setTimeout(resolve, 100))
  }

  throw new Error('WhatsApp did not confirm logout; session data was preserved')
}

export function hasRegisteredCredentials(phone) {
  try {
    const clean = cleanPhone(phone)
    const file = path.join(SESSIONS_ROOT, clean, 'creds.json')
    return JSON.parse(fs.readFileSync(file, 'utf8')).registered === true
  } catch { return false }
}

export function formatPairingCode(code) {
  const clean = String(code || '').replace(/[^a-z0-9]/gi, '').toUpperCase()
  return clean.match(/.{1,4}/g)?.join('-') || clean
}

export function getPairingCode(sock, phone, mode = 'normal') {
  return new Promise((resolve, reject) => {
    const clean = cleanPhone(phone)

    if (clean.length < 8 || clean.length > 15) {
      return reject(new Error('Invalid number — country code first, no leading 0, no +, no spaces. Example: 256772123456'))
    }

    const current = activeSessions.get(clean)
    const liveSocket = current?.sock

    if (liveSocket?.ws?.readyState === 1 && !!liveSocket?.user?.id) {
      return reject(new Error('Already connected'))
    }

    if (
      sock._pairingInProgress &&
      (
        sock._pairingRequestPending ||
        Number(sock._pairingCodeExpiresAt || 0) > Date.now()
      )
    ) {
      return reject(new Error('A pairing request or code is already active. Wait for it to expire before requesting another.'))
    }

    const TIMEOUT_MS = 25_000
    let settled = false
    let timer
    let requestTimer

    sock._pairingInProgress = true
    sock._pairingRequestPending = true
    sock._pairingCodeExpiresAt = 0

    const settle = (err, code) => {
      if (settled) return
      settled = true

      clearTimeout(timer)
      clearTimeout(requestTimer)
      sock._pairingRequestPending = false

      if (err) {
        sock._pairingInProgress = false
        sock._pairingCodeExpiresAt = 0
        reject(err)
        return
      }

      sock._pairingInProgress = true
      sock._pairingCodeExpiresAt = Date.now() + 5 * 60 * 1000

      clearTimeout(sock._pairingExpiryTimer)
      sock._pairingExpiryTimer = setTimeout(() => {
        sock._pairingInProgress = false
        sock._pairingRequestPending = false
        sock._pairingCodeExpiresAt = 0
        sock._pairingExpiryTimer = null
      }, 5 * 60 * 1000)

      sock._pairingExpiryTimer.unref?.()
      resolve(code)
    }

    timer = setTimeout(() => {
      settle(new Error('Timed out — code request failed. Request a new code.'))
    }, TIMEOUT_MS)

    requestTimer = setTimeout(() => {
      Promise.resolve(sock.requestPairingCode(clean))
        .then(code => {
          if (!code) {
            return settle(new Error('WhatsApp returned an empty code.'))
          }
          settle(null, formatPairingCode(code))
        })
        .catch(error => settle(error))
    }, 3000)
  })
}

// ONLY /disconnect calls this. Nothing else in this file deletes a folder by itself.
export async function clearSession(phone, options = {}) {
  phone = cleanPhone(phone)

  if (!phone || phone.length < 8 || phone.length > 15) {
    throw new Error('Invalid phone number')
  }

  if (isPermanentDisconnecting(phone)) {
    throw new Error('This phone is undergoing permanent disconnect')
  }

  const expectedLeaseToken = options.expectedLeaseToken || null;
  const expectedSocket = options.expectedSocket || null;

  const expectedOwnerIsCurrent = () => {
    if (!expectedLeaseToken && !expectedSocket) return true;
    if (expectedSocket && !expectedLeaseToken) return false;

    const lease = getPhoneLease(phone);
    if (!lease || lease.lost || lease.released) return false;
    if (lease.token !== expectedLeaseToken) return false;

    if (expectedSocket) {
      const current = activeSessions.get(phone);
      if (current?.sock !== expectedSocket) return false;
      if (expectedSocket._stormLeaseToken !== expectedLeaseToken) return false;
    }

    return true;
  };

  if (!expectedOwnerIsCurrent()) return false;

  if (_sessionCleanups.has(phone)) {
    throw new Error('Cleanup is already running for this phone')
  }

  _sessionCleanups.add(phone)

  try {
    const pending = _sessionStarts.get(phone)
    if (pending) {
      try {
        await pending
      } catch {}
    }

    if (!expectedOwnerIsCurrent()) return false;
    return await clearSessionUnlocked(phone, options)
  } finally {
    _sessionCleanups.delete(phone)
  }
}

async function clearSessionUnlocked(
  phone,
  {
    clearSettings = true,
    releaseLease = true,
    purgeSettings = false,
    expectedLeaseToken = null,
    expectedSocket = null
  } = {}
) {
  phone = cleanPhone(phone)

  if (expectedSocket && !expectedLeaseToken) return false;

  if (expectedLeaseToken || expectedSocket) {
    const lease = getPhoneLease(phone);
    const current = activeSessions.get(phone);

    if (
      !lease ||
      lease.lost ||
      lease.released ||
      lease.token !== expectedLeaseToken ||
      (expectedSocket && (
        current?.sock !== expectedSocket ||
        expectedSocket._stormLeaseToken !== expectedLeaseToken
      ))
    ) return false;
  }

  const session = activeSessions.get(phone)

  if (session) {
    if (session.reconnectTimer) clearTimeout(session.reconnectTimer)
    if (session.sock?._presenceInterval) clearInterval(session.sock._presenceInterval)
    if (session.sock?._pairingExpiryTimer) clearTimeout(session.sock._pairingExpiryTimer)
  }

  // Remove the session first so its close event cannot schedule a reconnect.
  activeSessions.delete(phone)

  if (session) {
    try {
      session.sock?.end?.()
    } catch {}
  }

  const dir = path.join(SESSIONS_ROOT, phone)

  try {
    fs.rmSync(dir, { recursive: true, force: true })
  } catch (error) {
    throw new Error(`Could not remove session folder for +${phone}: ${error.message}`)
  }

  if (fs.existsSync(dir)) {
    throw new Error(`Session folder still exists for +${phone}`)
  }

  if (clearSettings) {
    const prefixes = [
      'ai_history', 'ai_settings', 'antibug', 'antidelete',
      'antigroupmention', 'antilink', 'antilink2', 'antilink2_warns',
      'automute', 'lang', 'mode', 'prefix', 'sudo', 'vip',
      'warns', 'warnlimit'
    ]

    const databaseDir = path.join(process.cwd(), 'database')
    const archiveRoot = path.join(
      databaseDir,
      'disconnected-settings',
      phone
    )

    if (purgeSettings) {
      // Permanent disconnect: remove only this phone's personal settings.
      for (const prefix of prefixes) {
        const filename = `${prefix}_${phone}.json`
        const source = path.join(databaseDir, filename)

        try {
          fs.rmSync(source, { force: true })
        } catch (error) {
          throw new Error(`Could not remove ${filename}: ${error.message}`)
        }

        if (fs.existsSync(source)) {
          throw new Error(`Settings file still exists: ${filename}`)
        }
      }

      try {
        fs.rmSync(archiveRoot, { recursive: true, force: true })
      } catch (error) {
        throw new Error(`Could not remove archived settings: ${error.message}`)
      }

      if (fs.existsSync(archiveRoot)) {
        throw new Error(`Archived settings still exist for +${phone}`)
      }

      console.log(`[SESSION] Personal settings permanently removed for +${phone}`)
    } else {
      // Normal disconnect: archive personal settings for possible restoration.
      const archiveDir = path.join(archiveRoot, String(Date.now()))
      let archivedAny = false

      for (const prefix of prefixes) {
        const filename = `${prefix}_${phone}.json`
        const source = path.join(databaseDir, filename)

        if (!fs.existsSync(source)) continue

        try {
          fs.mkdirSync(archiveDir, { recursive: true })
          fs.copyFileSync(source, path.join(archiveDir, filename))
          fs.unlinkSync(source)
          archivedAny = true
        } catch (error) {
          console.error(`[SESSION] Could not archive ${filename}:`, error.message)
        }
      }

      if (archivedAny) {
        console.log(`[SESSION] Settings reset for +${phone}; backup saved in database/disconnected-settings/`)
      }
    }

    try {
      const { clearConfigCache } = await import('../lib/context.js')
      clearConfigCache(`./database/prefix_${phone}.json`)
      clearConfigCache(`database/prefix_${phone}.json`)
      clearConfigCache(path.join(databaseDir, `prefix_${phone}.json`))
    } catch (error) {
      console.error('[SESSION] Prefix cache reset failed:', error.message)
    }
  }

  if (releaseLease) {
    await releasePhoneLease(phone, expectedLeaseToken)
  }

  return true
}

function attachHooks(sock, hooks = {}) {
  if (!sock || !hooks) return
  try {
    if (hooks.onMessage && !sock._stormHandlerAttached) {
      const handler = hooks.onMessage(sock)
      if (typeof handler === 'function') {
        sock._stormHandlerAttached = true
        sock.ev.on('messages.upsert', handler)
      }
    }
    if (hooks.onGroupUpdate && !sock._stormGroupAttached) {
      sock._stormGroupAttached = true
      sock.ev.on('group-participants.update', (anu) => hooks.onGroupUpdate(sock, anu, sock._sessionPhone))
    }
  } catch (e) { console.log('[pairManager] attachHooks err', e.message) }
}

export async function startSession(phone, tgChatId = null, forceNew = false, hooks = {}) {
  phone = cleanPhone(phone)

  if (!phone || phone.length < 8 || phone.length > 15) {
    throw new Error('Invalid phone number')
  }

  if (_sessionCleanups.has(phone)) {
    throw new Error('This phone is currently being cleaned up')
  }

  if (isPermanentDisconnecting(phone)) {
    throw new Error('This phone is being permanently disconnected')
  }

  let sessionLease = null
  sessionLease = await ensurePhoneLease(phone, {
    onLost: async (error) => {
      // A lost older lease must never remove a session owned by a newer lease.
      const currentLease = getPhoneLease(phone)
      if (currentLease && currentLease.token !== sessionLease?.token) return

      const current = activeSessions.get(phone)
      if (
        current?.sock &&
        current.sock._stormLeaseToken &&
        current.sock._stormLeaseToken !== sessionLease?.token
      ) return

      // Mark only the owner record belonging to this lost lease.
      try {
        if (sessionLease?.token && sessionLease?.serverId) {
          updateLocalPhoneState(
            phone,
            sessionLease.serverId,
            sessionLease.token,
            'disconnected'
          )
        }
      } catch (stateError) {
        console.error(`[${phone}] Could not update state after lease loss:`, stateError.message)
      }

      if (current?.reconnectTimer) {
        clearTimeout(current.reconnectTimer)
      }

      if (activeSessions.get(phone) === current) {
        activeSessions.delete(phone)
      }

      const inFlight = _sessionStarts.get(phone)
      if (inFlight && current?.sock?._stormLeaseToken === sessionLease?.token) {
        _sessionStarts.delete(phone)
      }

      try {
        if (current?.sock?._stormLeaseToken === sessionLease?.token) {
          current.sock.end?.(error)
        }
      } catch {}

      try {
        await hooks.onLeaseLost?.(phone, error, sessionLease)
      } catch (callbackError) {
        console.error(`[${phone}] Lease cleanup callback failed:`, callbackError.message)
      }

      console.error(`[${phone}] WhatsApp stopped because its lease was lost`)
    }
  })

  if (_sessionCleanups.has(phone)) {
    throw new Error('This phone is currently being cleaned up')
  }

  if (isPermanentDisconnecting(phone)) {
    throw new Error('This phone is being permanently disconnected')
  }

  const existing = activeSessions.get(phone)
  const alreadyRegistered = hasRegisteredCredentials(phone) || existing?.registered === true

  // Reuse a registered socket only while its WebSocket is open.
  if (
    !forceNew &&
    existing?.sock &&
    alreadyRegistered &&
    existing.sock.ws?.readyState === 1 &&
    existing.sock._stormLeaseToken === sessionLease.token &&
    !existing.sock._pairingInProgress
  ) {
    if (tgChatId) existing.tgChatId = tgChatId
    attachHooks(existing.sock, hooks)
    return existing.sock
  }

  // Reuse a pending pairing socket only while it is still open.
  if (
    !forceNew &&
    existing?.sock &&
    existing.sock._pairingInProgress &&
    (
      existing.sock._pairingRequestPending ||
      Number(existing.sock._pairingCodeExpiresAt || 0) > Date.now()
    ) &&
    existing.sock.ws?.readyState === 1 &&
    existing.sock._stormLeaseToken === sessionLease.token
  ) {
    return existing.sock
  }

  // Replace a stale socket without deleting its saved session folder.
  if (!forceNew && existing?.sock) {
    try {
      existing.sock.end?.(new Error('Replacing stale socket'))
    } catch {}

    activeSessions.delete(phone)
    _sessionStarts.delete(phone)
  }

  if (!forceNew && existing && !existing.sock) {
    activeSessions.delete(phone)
    _sessionStarts.delete(phone)
  }

  if (forceNew) {
    console.log(`[${phone}] Force new — clearing old session`)
    await clearSession(phone, {
      clearSettings: false,
      releaseLease: false
    })
    await new Promise(r => setTimeout(r, 800))

    if (_sessionCleanups.has(phone)) {
      throw new Error("This phone is currently being cleaned up")
    }

    const concurrentStart = _sessionStarts.get(phone)
    if (concurrentStart) return concurrentStart
  }

  const inFlight = _sessionStarts.get(phone)
  if (inFlight && !forceNew) return inFlight

  const promise = _createSession(phone, tgChatId, hooks, sessionLease)
  _sessionStarts.set(phone, promise)
  try {
    return await promise
  } finally {
    if (_sessionStarts.get(phone) === promise) _sessionStarts.delete(phone)
  }
}

async function _createSession(phone, tgChatId = null, hooks = {}, sessionLease = null) {
  phone = cleanPhone(phone)
  const sessionDir = path.join(SESSIONS_ROOT, phone)
  fs.mkdirSync(sessionDir, { recursive: true })

  const version = await getBaileysVersion()

  if (isPermanentDisconnecting(phone)) {
    throw new Error('This phone is being permanently disconnected')
  }

  const leaseIsCurrent = () => {
    const currentLease = getPhoneLease(phone)
    return Boolean(
      sessionLease?.token &&
      currentLease &&
      !currentLease.lost &&
      !currentLease.released &&
      currentLease.token === sessionLease.token
    )
  }

  if (!leaseIsCurrent()) {
    throw new Error('Phone lease was lost before WhatsApp socket creation')
  }

  const { sock, state } = await createWhatsAppSocket({
    sessionDir,
    version,
    browser: Browsers.ubuntu('Chrome'),
    socketOptions: {
      syncFullHistory: false,
      markOnlineOnConnect: false,
      connectTimeoutMs: 60000,
      keepAliveIntervalMs: 15000,
      defaultQueryTimeoutMs: 60000,
      emitOwnEvents: true,
      generateHighQualityLinkPreview: false,
      getMessage: async () => ({ conversation: ' ' })
    }
  });

  // Prevent a socket created under an old lease from being registered.
  if (!leaseIsCurrent()) {
    try { sock?.end?.() } catch {}
    throw new Error('Phone lease changed during WhatsApp socket creation')
  }

  // Prevent a socket created during cleanup or permanent disconnect from being registered.
  if (_sessionCleanups.has(phone) || isPermanentDisconnecting(phone)) {
    try {
      sock?.end?.()
    } catch (error) {
      console.error('[DISCONNECT] Could not close newly created socket:', error.message)
    }
    throw new Error(
      isPermanentDisconnecting(phone)
        ? 'This phone is being permanently disconnected'
        : 'This phone is currently being cleaned up'
    )
  }

  stormWrap(sock)
  sock._sessionPhone = phone
  sock._stormLeaseToken = sessionLease.token
  activeSessions.set(phone, {
    sock,
    leaseToken: sessionLease.token,
    tgChatId,
    retries: 0,
    connected: false,
    registered: Boolean(state.creds?.registered),
    reconnectTimer: null,
    disconnectedSince: null,
    disconnectedAt: null
  })

  attachHooks(sock, hooks)

  sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      const current = activeSessions.get(phone);
      const openingLease = getPhoneLease(phone);

      if (
        !current ||
        current.sock !== sock ||
        current.leaseToken !== sock._stormLeaseToken ||
        !openingLease ||
        openingLease.lost ||
        openingLease.released ||
        openingLease.token !== sock._stormLeaseToken
      ) return;

      try {
        fs.rmSync(
          path.join(SESSIONS_ROOT, phone, '.storm-logged-out.json'),
          { force: true }
        )
      } catch {}
      sock._pairingInProgress = false
      if (current.reconnectTimer) clearTimeout(current.reconnectTimer)
      activeSessions.set(phone, {
        ...current,
        sock,
        tgChatId,
        connected: true,
        registered: true,
        retries: 0,
        reconnectTimer: null,
        disconnectedSince: null,
        disconnectedAt: null
      })
      console.log(`✅ STORM SUBBOT ${phone} CONNECTED`)
      attachHooks(sock, hooks)

      const connectedLease = sessionLease;

      if (hooks.onOpen) {
        await hooks.onOpen(sock, phone).catch(error => {
          console.log('Session onOpen hook error:', error.message);
        });
      }

      // Do not mark a socket online if its callback cleared the session.
      const currentSession = activeSessions.get(phone);
      const currentLease = getPhoneLease(phone);

      if (
        !connectedLease ||
        !currentSession ||
        currentSession.sock !== sock ||
        !currentLease ||
        currentLease.lost ||
        currentLease.released ||
        currentLease.token !== connectedLease.token
      ) {
        console.log(`Skipping stale online update for ${phone}`);
        return;
      }

      await updateCentralPhoneState(phone, 'online', currentLease);
      return
    }

    if (connection === 'close') {
      if (sock._presenceInterval) {
        clearInterval(sock._presenceInterval)
        sock._presenceInterval = null
      }
      const current = activeSessions.get(phone)
      if (!current || current.sock !== sock) return
      const session = current
      const closingLease = getPhoneLease(phone)
      if (
        !sock._stormLeaseToken ||
        !closingLease ||
        closingLease.lost ||
        closingLease.released ||
        closingLease.token !== sock._stormLeaseToken
      ) return
      const code = lastDisconnect?.error?.output?.statusCode
      if (code !== 515) {
        console.log(`[${phone}] close code:${code} msg:${lastDisconnect?.error?.message || ''}`)
      }

      // Record the temporary offline state before restart or retry handling.
      await updateCentralPhoneState(phone, 'disconnected', closingLease);

      const afterOfflineUpdate = activeSessions.get(phone)
      const afterOfflineLease = getPhoneLease(phone)
      if (
        !afterOfflineUpdate ||
        afterOfflineUpdate.sock !== sock ||
        !afterOfflineLease ||
        afterOfflineLease.token !== closingLease.token
      ) return

      if (code === 515) {
        const t = setTimeout(() => {
          const cur = activeSessions.get(phone)
          if (!cur || cur.reconnectTimer !== t) return
          cur.reconnectTimer = null
          activeSessions.set(phone, cur)
          startSession(phone, tgChatId, false, hooks).catch(() => {})
        }, 7000)
        session.reconnectTimer = t
        activeSessions.set(phone, { ...session, sock: null, connected: false, reconnectTimer: t })
        return
      }

      const isRealLogout = code === DisconnectReason.loggedOut || code === 401
      if (isRealLogout) {
        if (sock._pairingInProgress) {
          // FIX: Pairing failed - DO NOT open a dead socket, DO NOT delete folder.
          // Clear flag, keep folder, keep entry as disconnected.
          // Next /pair will request a FRESH code -> WhatsApp sends fresh push notification.
          console.log(`[${phone}] Pairing not completed — kept folder, next /pair will request fresh code`)
          sock._pairingInProgress = false
          activeSessions.set(phone, { ...session, sock: null, _closingSocket: sock, connected: false, disconnectedSince: Date.now(), disconnectedAt: Date.now(), reconnectTimer: null })

          await updateCentralPhoneState(phone, 'interrupted', closingLease);
          const interruptedCurrent = activeSessions.get(phone)
          const interruptedLease = getPhoneLease(phone)
          if (interruptedCurrent?._closingSocket !== sock || interruptedLease?.token !== closingLease.token) return
          await releasePhoneLease(phone, sock._stormLeaseToken).catch(() => false);

          if (hooks.onPairingInterrupted) {
            await hooks.onPairingInterrupted(phone, tgChatId, sock).catch(() => {});
          }
          return
        }
        // FIX: Logged out - KEEP FOLDER. Only /disconnect deletes.
try {
  fs.writeFileSync(
    path.join(SESSIONS_ROOT, phone, '.storm-logged-out.json'),
    JSON.stringify({
      phone,
      loggedOutAt: Date.now(),
      reason: lastDisconnect?.error?.message || 'WhatsApp logged out'
    }, null, 2)
  )
} catch (error) {
  console.error(`[${phone}] Could not save logout marker:`, error.message)
}

        // Before this fix, it did rmSync here and TOTAL dropped by itself.
        console.log(`[${phone}] Logged out — KEEPING folder, marked disconnected. Only /disconnect deletes.`)
        activeSessions.set(phone, {
          ...session,
          sock: null,
          connected: false,
          loggedOut: true,
          disconnectedSince: Date.now(),
          disconnectedAt: Date.now(),
          reconnectTimer: null,
          _closingSocket: sock
        })

        await updateCentralPhoneState(phone, 'logged_out', closingLease);
        const loggedOutCurrent = activeSessions.get(phone)
        const loggedOutLease = getPhoneLease(phone)
        if (loggedOutCurrent?._closingSocket !== sock || loggedOutLease?.token !== closingLease.token) return
        await releasePhoneLease(phone, sock._stormLeaseToken).catch(() => false);

        if (hooks.onLoggedOut) {
          await hooks.onLoggedOut(phone, tgChatId, sock).catch(() => {});
        }
        return
      }

      session.retries = (session.retries || 0) + 1
      if (!session.disconnectedSince) session.disconnectedSince = Date.now()
      activeSessions.set(phone, { ...session, sock: null, connected: false, disconnectedAt: Date.now() })

      if (session.retries > 20) {
        console.log(`[${phone}] Max retries — slowing to 8 min`)
        const t = setTimeout(() => {
          if (!activeSessions.has(phone)) return
          const cur = activeSessions.get(phone)
          if (cur?.reconnectTimer !== t) return
          cur.reconnectTimer = null
          activeSessions.set(phone, cur)
          startSession(phone, tgChatId, false, hooks).catch(() => {})
        }, 8 * 60 * 1000)
        session.reconnectTimer = t
        activeSessions.set(phone, { ...session, sock: null, connected: false, reconnectTimer: t })
        return
      }

      const errMsg = lastDisconnect?.error?.message || ''
      const isNetErr = ['ECONNRESET', 'ETIMEDOUT', 'EPIPE', 'ENOTFOUND', 'EFATAL'].some(c => errMsg.includes(c))
      const jitter = Math.random() * 2500
      const delayMs = isNetErr
        ? 4000 + jitter
        : Math.floor(Math.min(5000 * Math.pow(1.55, session.retries - 1), 75_000) + jitter)

      console.log(`[${phone}] Reconnecting in ${Math.round(delayMs / 1000)}s (retry ${session.retries})`)
      if (session.reconnectTimer) clearTimeout(session.reconnectTimer)
      const t = setTimeout(() => {
        if (!activeSessions.has(phone)) return
        const cur = activeSessions.get(phone)
        if (cur?.reconnectTimer !== t) return
        cur.reconnectTimer = null
        activeSessions.set(phone, cur)
        startSession(phone, tgChatId, false, hooks).catch(() => {})
      }, delayMs)
      session.reconnectTimer = t
      activeSessions.set(phone, { ...session, sock: null, connected: false, reconnectTimer: t })
    }
  })

  return sock
}

export async function resumeSessions(hooks = {}) {
  if (!fs.existsSync(SESSIONS_ROOT)) return
  const phones = fs.readdirSync(SESSIONS_ROOT)
    .filter(d => fs.existsSync(path.join(SESSIONS_ROOT, d, 'creds.json')))
  if (!phones.length) return
  console.log(`\n📂 Resuming ${phones.length} session(s): ${phones.join(', ')}\n`)
  for (const phone of phones) {
    if (!hasRegisteredCredentials(phone)) {
      console.log(`[${phone}] [RESTORE] Skipping: credentials not registered`)
      continue
    }
    console.log(`[${phone}] [RESTORE] Registered credentials found`)
    try {
      const existingOwner = getLocalPhoneOwner(phone)

      if (!existingOwner) {
        console.log(`[${phone}] [RESTORE] Skipping: no existing phone owner`)
        continue
      }

      console.log(`[${phone}] [RESTORE] Owner found; saved state=${existingOwner.state}`)
      console.log(`[${phone}] [RESTORE] Acquiring lease`)
      const lease = await ensurePhoneLease(phone)
      console.log(`[${phone}] [RESTORE] Lease acquired`)

      const ownership = refreshExistingLocalPhoneOwnerLease(
        phone,
        lease.serverId,
        lease.token
      )

      if (!ownership?.exists || !ownership?.refreshed) {
        console.log(`[${phone}] [RESTORE] Skipping: owner validation failed`)
        continue
      }

      console.log(`[${phone}] [RESTORE] Owner validated; starting WhatsApp socket`)
      const sock = await startSession(phone, null, false, hooks)
      console.log(`[${phone}] [RESTORE] Socket created; readyState=${sock?.ws?.readyState ?? 'unknown'}`)
    } catch (e) {
      console.error(`[${phone}] [RESTORE] Failed:`, e.stack || e.message)
    }
    await new Promise(r => setTimeout(r, 2000 + Math.random() * 2000))
  }
}

export { SESSIONS_ROOT }
