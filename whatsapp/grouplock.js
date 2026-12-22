import fs from 'fs'

const timers = new Map()
const cache = new Map()

const MAX_TIMER = 2147480000
const MAX_DURATION = 30 * 24 * 60 * 60 * 1000

function fileFor(botId) {
  return `./database/grouplock_${botId}.json`
}

function readDb(botId) {
  if (cache.has(botId)) return cache.get(botId)

  let db = {}

  try {
    const file = fileFor(botId)
    if (fs.existsSync(file)) {
      db = JSON.parse(fs.readFileSync(file, 'utf8'))
    }
  } catch (error) {
    console.error('[GROUP LOCK] Database read error:', error.message)
  }

  if (!db || typeof db !== 'object' || Array.isArray(db)) db = {}

  cache.set(botId, db)
  return db
}

function writeDb(botId, db) {
  fs.mkdirSync('./database', { recursive: true })
  fs.writeFileSync(fileFor(botId), JSON.stringify(db, null, 2))
  cache.set(botId, db)
}

function timerKey(botId, chat) {
  return `${botId}:${chat}`
}

export function isGroupLocked(botId, chat) {
  if (!botId || !chat) return false
  return Boolean(readDb(String(botId))[chat])
}

export function parseLockDuration(args = []) {
  const input = args.join(' ').toLowerCase()
  const pattern = /(\d+)\s*(days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\b/g

  let total = 0
  let match

  while ((match = pattern.exec(input)) !== null) {
    const amount = Number(match[1])
    const unit = match[2]

    if (unit.startsWith('d')) total += amount * 86400000
    else if (unit.startsWith('h')) total += amount * 3600000
    else if (unit.startsWith('m')) total += amount * 60000
    else total += amount * 1000
  }

  if (!Number.isFinite(total) || total < 1000 || total > MAX_DURATION) {
    throw new Error('Use a duration between 1 second and 30 days.')
  }

  return total
}

function formatDuration(ms) {
  let seconds = Math.ceil(ms / 1000)

  const days = Math.floor(seconds / 86400)
  seconds %= 86400

  const hours = Math.floor(seconds / 3600)
  seconds %= 3600

  const minutes = Math.floor(seconds / 60)
  seconds %= 60

  return [
    days ? `${days}d` : '',
    hours ? `${hours}h` : '',
    minutes ? `${minutes}m` : '',
    seconds ? `${seconds}s` : ''
  ].filter(Boolean).join(' ') || '0s'
}

async function finishLock(sock, botId, chat) {
  const db = readDb(botId)
  if (!db[chat]) return false

  // Only remove the saved lock after WhatsApp confirms the group opened.
  await sock.groupSettingUpdate(chat, 'not_announcement')

  delete db[chat]
  writeDb(botId, db)

  const key = timerKey(botId, chat)
  if (timers.has(key)) {
    clearTimeout(timers.get(key))
    timers.delete(key)
  }

  await sock.sendMessage(chat, {
    text: '🔓 ɢʀᴏᴜᴘ ʟᴏᴄᴋ ᴄᴏᴍᴘʟᴇᴛᴇᴅ\n\nᴛʜᴇ ᴛɪᴍᴇ ɪs ᴜᴘ. ᴛʜᴇ ɢʀᴏᴜᴘ ɪs ɴᴏᴡ ᴏᴘᴇɴ.\n\n> STORM CYBER MD'
  })

  console.log(`[GROUP LOCK] Completed: ${chat}`)
  return true
}

function scheduleTimer(sock, botId, chat, executeAt) {
  const key = timerKey(botId, chat)

  if (timers.has(key)) {
    clearTimeout(timers.get(key))
    timers.delete(key)
  }

  const remaining = executeAt - Date.now()

  if (remaining <= 0) {
    finishLock(sock, botId, chat).catch(error => {
      console.error('[GROUP LOCK] Finish error:', error.message)
    })
    return
  }

  const timer = setTimeout(() => {
    if (Date.now() < executeAt) {
      scheduleTimer(sock, botId, chat, executeAt)
      return
    }

    timers.delete(key)

    finishLock(sock, botId, chat).catch(error => {
      console.error('[GROUP LOCK] Finish error:', error.message)
    })
  }, Math.min(remaining, MAX_TIMER))

  timers.set(key, timer)
}

export async function activateGroupLock(sock, botId, chat, durationMs, activatedBy) {
  const db = readDb(botId)
  const previous = db[chat]

  const executeAt = Date.now() + durationMs

  // Save first so a restart can recover the lock.
  db[chat] = {
    executeAt,
    activatedBy: String(activatedBy || ''),
    createdAt: Date.now()
  }

  writeDb(botId, db)

  try {
    await sock.groupSettingUpdate(chat, 'announcement')
  } catch (error) {
    if (previous) db[chat] = previous
    else delete db[chat]

    writeDb(botId, db)
    throw error
  }

  scheduleTimer(sock, botId, chat, executeAt)

  return executeAt
}

export async function cancelGroupLock(sock, botId, chat) {
  const db = readDb(botId)
  const existed = Boolean(db[chat])

  // Open first. Keep the saved lock if WhatsApp fails.
  await sock.groupSettingUpdate(chat, 'not_announcement')

  if (existed) {
    delete db[chat]
    writeDb(botId, db)
  }

  const key = timerKey(botId, chat)

  if (timers.has(key)) {
    clearTimeout(timers.get(key))
    timers.delete(key)
  }

  return existed
}

export async function restoreGroupLocks(sock, botId) {
  const db = readDb(String(botId))

  for (const [chat, lock] of Object.entries(db)) {
    const executeAt = Number(lock?.executeAt)

    if (!Number.isFinite(executeAt)) {
      delete db[chat]
      writeDb(String(botId), db)
      continue
    }

    try {
      if (executeAt <= Date.now()) {
        await finishLock(sock, String(botId), chat)
      } else {
        await sock.groupSettingUpdate(chat, 'announcement')
        scheduleTimer(sock, String(botId), chat, executeAt)
        console.log(`[GROUP LOCK] Restored: ${chat}`)
      }
    } catch (error) {
      console.error(
        `[GROUP LOCK] Restore failed for ${chat}:`,
        error.message
      )
    }
  }
}
