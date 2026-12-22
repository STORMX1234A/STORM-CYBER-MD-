const botLimits = new Map()

const DEFAULT_LIMITS = {
  maxActions: 10,
  windowMs: 60000
}

function normalizeBotNumber(botNumber) {
  return String(botNumber || '').replace(/\D/g, '')
}

export function configureSafety(botNumber, options = {}) {
  const botId = normalizeBotNumber(botNumber)

  if (!botId) {
    throw new Error('[Guardian Safety] Bot number is required.')
  }

  const limits = {
    ...DEFAULT_LIMITS,
    ...options
  }

  if (
    !Number.isInteger(limits.maxActions) ||
    limits.maxActions < 1 ||
    !Number.isFinite(limits.windowMs) ||
    limits.windowMs < 1000
  ) {
    throw new Error('[Guardian Safety] Invalid safety limits.')
  }

  botLimits.set(botId, {
    limits,
    actions: []
  })

  return true
}

export function canPerformAction(botNumber) {
  const botId = normalizeBotNumber(botNumber)

  if (!botId) return false

  if (!botLimits.has(botId)) {
    configureSafety(botId)
  }

  const record = botLimits.get(botId)
  const now = Date.now()

  record.actions = record.actions.filter(
    time => now - time < record.limits.windowMs
  )

  if (record.actions.length >= record.limits.maxActions) {
    return false
  }

  record.actions.push(now)
  return true
}

export function getSafetyStatus(botNumber) {
  const botId = normalizeBotNumber(botNumber)
  return botLimits.get(botId) || null
}

export function resetSafety(botNumber) {
  const botId = normalizeBotNumber(botNumber)
  return botLimits.delete(botId)
}
