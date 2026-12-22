const LOG_LEVELS = {
  INFO: 1,
  WARN: 2,
  ERROR: 3
}

const botLogs = new Map()

function normalizeBotNumber(botNumber) {
  return String(botNumber || '').replace(/\D/g, '')
}

export function logGuardian(botNumber, level, message) {
  const botId = normalizeBotNumber(botNumber)
  const selectedLevel = String(level || 'INFO').toUpperCase()

  if (!botId) {
    throw new Error('[Guardian Logger] Bot number is required.')
  }

  if (!LOG_LEVELS[selectedLevel]) {
    throw new Error('[Guardian Logger] Invalid log level.')
  }

  const entry = {
    botNumber: botId,
    level: selectedLevel,
    message: String(message),
    timestamp: new Date().toISOString()
  }

  if (!botLogs.has(botId)) {
    botLogs.set(botId, [])
  }

  const logs = botLogs.get(botId)
  logs.push(entry)

  // Keep only the latest 200 entries per bot.
  if (logs.length > 200) {
    logs.shift()
  }

  if (selectedLevel === 'ERROR') {
    console.error(`[Guardian][${botId}] ${entry.message}`)
  } else if (selectedLevel === 'WARN') {
    console.warn(`[Guardian][${botId}] ${entry.message}`)
  } else {
    console.log(`[Guardian][${botId}] ${entry.message}`)
  }

  return entry
}

export function getGuardianLogs(botNumber, limit = 50) {
  const botId = normalizeBotNumber(botNumber)
  const logs = botLogs.get(botId) || []

  return logs.slice(-Math.max(1, Number(limit) || 50))
}

export function clearGuardianLogs(botNumber) {
  return botLogs.delete(normalizeBotNumber(botNumber))
}

export function getGuardianLogLevels() {
  return { ...LOG_LEVELS }
}
