const botRecords = new Map()

const DEFAULT_CONFIG = {
  maxMessages: 5,
  windowMs: 10000,
  duplicateWindowMs: 15000
}

function normalizeBot(botNumber) {
  return String(botNumber || '').replace(/\D/g, '')
}

export function configureMessageGuard(botNumber, options = {}) {
  const botId = normalizeBot(botNumber)

  if (!botId) {
    throw new Error('[Message Guard] Bot number is required.')
  }

  const config = {
    ...DEFAULT_CONFIG,
    ...options
  }

  if (
    !Number.isInteger(config.maxMessages) ||
    config.maxMessages < 1 ||
    !Number.isFinite(config.windowMs) ||
    config.windowMs < 1000 ||
    !Number.isFinite(config.duplicateWindowMs) ||
    config.duplicateWindowMs < 1000
  ) {
    throw new Error('[Message Guard] Invalid configuration.')
  }

  botRecords.set(botId, {
    config,
    messages: [],
    recent: new Map()
  })

  return true
}

export function canSendMessage(botNumber, message) {
  const botId = normalizeBot(botNumber)

  if (!botId) return { allowed: false, reason: 'invalid_bot' }

  if (!botRecords.has(botId)) {
    configureMessageGuard(botId)
  }

  const record = botRecords.get(botId)
  const now = Date.now()
  const content = String(message || '').trim()

  if (!content) {
    return { allowed: false, reason: 'empty_message' }
  }

  record.messages = record.messages.filter(
    time => now - time < record.config.windowMs
  )

  for (const [key, time] of record.recent) {
    if (now - time >= record.config.duplicateWindowMs) {
      record.recent.delete(key)
    }
  }

  if (record.recent.has(content)) {
    return { allowed: false, reason: 'duplicate_message' }
  }

  if (record.messages.length >= record.config.maxMessages) {
    return { allowed: false, reason: 'rate_limit' }
  }

  record.messages.push(now)
  record.recent.set(content, now)

  return { allowed: true, reason: 'approved' }
}

export function getMessageGuardStatus(botNumber) {
  return botRecords.get(normalizeBot(botNumber)) || null
}

export function resetMessageGuard(botNumber) {
  return botRecords.delete(normalizeBot(botNumber))
}
