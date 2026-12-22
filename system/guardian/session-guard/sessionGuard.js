const sessions = new Map()

function normalizeBot(botNumber) {
  return String(botNumber || '').replace(/\D/g, '')
}

export function registerSession(botNumber) {
  const botId = normalizeBot(botNumber)

  if (!botId) {
    throw new Error('[Session Guard] Bot number is required.')
  }

  if (!sessions.has(botId)) {
    sessions.set(botId, {
      botNumber: botId,
      status: 'unknown',
      registeredAt: Date.now(),
      lastChecked: null,
      lastError: null,
      logoutDetected: false
    })
  }

  return sessions.get(botId)
}

export function updateSessionStatus(botNumber, status) {
  const session = registerSession(botNumber)

  session.status = String(status || 'unknown')
  session.lastChecked = Date.now()

  if (session.status === 'connected') {
    session.logoutDetected = false
    session.lastError = null
  }

  if (
    session.status === 'loggedOut' ||
    session.status === 'logged_out'
  ) {
    session.logoutDetected = true
    console.warn(
      `[Session Guard][${session.botNumber}] Session logged out. Manual attention required.`
    )
  }

  return session
}

export function reportSessionError(botNumber, error) {
  const session = registerSession(botNumber)

  session.lastError = {
    message: error?.message || String(error),
    time: Date.now()
  }

  session.lastChecked = Date.now()
  session.status = 'error'

  return session
}

export function getSessionStatus(botNumber) {
  return sessions.get(normalizeBot(botNumber)) || null
}

export function getAllSessions() {
  return [...sessions.values()]
}

export function removeSessionRecord(botNumber) {
  return sessions.delete(normalizeBot(botNumber))
}
