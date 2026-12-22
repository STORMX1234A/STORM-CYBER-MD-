const connections = new Map()

const BASE_DELAY = 5000
const MAX_DELAY = 60000

function normalizeBotNumber(botNumber) {
  return String(botNumber || '').replace(/\D/g, '')
}

export function registerConnection(botNumber) {
  const botId = normalizeBotNumber(botNumber)

  if (!botId) {
    throw new Error('[Guardian Connection] Bot number is required.')
  }

  if (!connections.has(botId)) {
    connections.set(botId, {
      botNumber: botId,
      status: 'starting',
      attempts: 0,
      lastAttempt: null,
      lastConnected: null,
      lastError: null
    })
  }

  return connections.get(botId)
}

export function recordConnectionAttempt(botNumber) {
  const bot = registerConnection(botNumber)

  bot.attempts++
  bot.lastAttempt = Date.now()
  bot.status = 'connecting'

  const delay = Math.min(
    BASE_DELAY * (2 ** Math.min(bot.attempts - 1, 10)),
    MAX_DELAY
  )

  return {
    attempts: bot.attempts,
    delay
  }
}

export function recordConnectionSuccess(botNumber) {
  const bot = registerConnection(botNumber)

  bot.status = 'connected'
  bot.attempts = 0
  bot.lastConnected = Date.now()
  bot.lastError = null

  return bot
}

export function recordConnectionFailure(botNumber, error) {
  const bot = registerConnection(botNumber)

  bot.status = 'disconnected'
  bot.lastError = {
    message: error?.message || String(error),
    time: Date.now()
  }

  return bot
}

export function getConnectionStatus(botNumber) {
  return connections.get(normalizeBotNumber(botNumber)) || null
}

export function getAllConnections() {
  return [...connections.values()]
}

export function removeConnection(botNumber) {
  return connections.delete(normalizeBotNumber(botNumber))
}
