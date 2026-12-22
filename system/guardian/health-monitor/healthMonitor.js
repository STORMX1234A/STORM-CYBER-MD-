const botHealth = new Map()

function normalizeBotNumber(botNumber) {
  return String(botNumber || '').replace(/\D/g, '')
}

export function registerBot(botNumber) {
  const botId = normalizeBotNumber(botNumber)

  if (!botId) {
    throw new Error('[Guardian Health] Bot number is required.')
  }

  if (!botHealth.has(botId)) {
    botHealth.set(botId, {
      botNumber: botId,
      status: 'starting',
      connected: false,
      registeredAt: Date.now(),
      lastConnected: null,
      lastError: null
    })
  }

  return botHealth.get(botId)
}

export function updateBotStatus(botNumber, status) {
  const bot = registerBot(botNumber)

  bot.status = status
  bot.connected = status === 'connected'

  if (bot.connected) {
    bot.lastConnected = Date.now()
    bot.lastError = null
  }

  return bot
}

export function reportBotError(botNumber, error) {
  const bot = registerBot(botNumber)

  bot.lastError = {
    message: error?.message || String(error),
    time: Date.now()
  }

  bot.status = 'error'
  bot.connected = false

  return bot
}

export function getBotHealth(botNumber) {
  return botHealth.get(normalizeBotNumber(botNumber)) || null
}

export function getAllBotHealth() {
  return [...botHealth.values()]
}

export function removeBotHealth(botNumber) {
  return botHealth.delete(normalizeBotNumber(botNumber))
}
