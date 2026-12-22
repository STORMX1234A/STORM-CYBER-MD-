const schedulers = new Map()

export function startScheduler(botNumber) {
  const botId = String(botNumber || '').replace(/\D/g, '')

  if (!botId) {
    throw new Error('[Guardian Scheduler] Bot number is required.')
  }

  if (schedulers.has(botId)) {
    return false
  }

  schedulers.set(botId, {
    botNumber: botId,
    startedAt: Date.now(),
    tasks: new Map(),
    active: true
  })

  console.log(`[Guardian Scheduler] Started for ${botId}`)
  return true
}

export function stopScheduler(botNumber) {
  const botId = String(botNumber || '').replace(/\D/g, '')
  const scheduler = schedulers.get(botId)

  if (!scheduler) return false

  scheduler.active = false
  schedulers.delete(botId)

  console.log(`[Guardian Scheduler] Stopped for ${botId}`)
  return true
}

export function getScheduler(botNumber) {
  const botId = String(botNumber || '').replace(/\D/g, '')
  return schedulers.get(botId) || null
}

export function getAllSchedulers() {
  return [...schedulers.values()]
}
