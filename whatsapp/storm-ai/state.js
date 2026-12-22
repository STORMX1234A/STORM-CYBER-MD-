import fs from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../database/storm-ai'
)

const BOTS_DIR = path.join(ROOT, 'bots')
const CONVERSATIONS_DIR = path.join(ROOT, 'conversations')

const OFFLINE_EXPIRY = 48 * 60 * 60 * 1000

fs.mkdirSync(BOTS_DIR, { recursive: true })
fs.mkdirSync(CONVERSATIONS_DIR, { recursive: true })

function normalizeBotId(value) {
  const id = String(value ?? '').replace(/\D/g, '')

  if (!/^\d{8,20}$/.test(id)) {
    throw new Error('Invalid connected bot ID')
  }

  return id
}

function normalizeSenderId(value) {
  const id = String(value ?? '').replace(/\D/g, '')

  if (!/^\d{5,20}$/.test(id)) {
    throw new Error('Invalid conversation sender ID')
  }

  return id
}

function paths(botId, senderId = null) {
  const id = normalizeBotId(botId)
  let conversationName = `${id}.json`

  if (senderId !== null && senderId !== undefined) {
    const sender = normalizeSenderId(senderId)
    const hash = createHash('sha256')
      .update(sender)
      .digest('hex')
      .slice(0, 24)

    conversationName = `${id}_${hash}.json`
  }

  return {
    state: path.join(BOTS_DIR, `${id}.json`),
    conversation: path.join(CONVERSATIONS_DIR, conversationName)
  }
}

function readJSON(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

function writeJSON(file, data) {
  const temporary = `${file}.tmp`

  fs.writeFileSync(
    temporary,
    JSON.stringify(data, null, 2),
    { mode: 0o600 }
  )

  fs.renameSync(temporary, file)
}

function defaultState(botId) {
  return {
    version: 1,
    botId,
    isOnline: true,
    offlineSince: null,
    updatedAt: Date.now()
  }
}

function loadState(botId) {
  const files = paths(botId)
  const saved = readJSON(files.state)

  if (
    !saved ||
    saved.botId !== botId ||
    typeof saved.isOnline !== 'boolean'
  ) {
    return defaultState(botId)
  }

  return saved
}

function saveState(state) {
  const files = paths(state.botId)
  state.updatedAt = Date.now()
  writeJSON(files.state, state)
}

function cleanupExpiredConversation(botId, state) {
  if (state.isOnline || !state.offlineSince) return false

  const offlineDuration = Date.now() - state.offlineSince

  if (offlineDuration < OFFLINE_EXPIRY) return false

  const id = normalizeBotId(botId)

  // Remove legacy and sender-specific conversation files for this bot.
  for (const name of fs.readdirSync(CONVERSATIONS_DIR)) {
    if (
      name === `${id}.json` ||
      (name.startsWith(`${id}_`) && name.endsWith('.json'))
    ) {
      try {
        fs.unlinkSync(path.join(CONVERSATIONS_DIR, name))
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
      }
    }
  }

  return true
}

function isConnectedBotOwner(botId, ctx) {
  if (!ctx) return false

  const owner =
    ctx.isOwner === true ||
    ctx.isSubBotOwner === true

  if (!owner) return false

  try {
    return normalizeBotId(ctx.botIdNum) === botId
  } catch {
    return false
  }
}

export function getStormAIState(botId) {
  const id = normalizeBotId(botId)
  const state = loadState(id)

  cleanupExpiredConversation(id, state)

  return { ...state }
}

export function isStormAIOnline(botId) {
  return getStormAIState(botId).isOnline
}

export function setStormAIOffline(botId, ctx) {
  const id = normalizeBotId(botId)

  if (!isConnectedBotOwner(id, ctx)) {
    return { ok: false, reason: 'owner-only' }
  }

  const state = loadState(id)

  if (!state.isOnline) {
    return { ok: true, alreadyOffline: true, state: { ...state } }
  }

  state.isOnline = false
  state.offlineSince = Date.now()

  saveState(state)

  return { ok: true, alreadyOffline: false, state: { ...state } }
}

export function setStormAIOnline(botId, ctx) {
  const id = normalizeBotId(botId)

  if (!isConnectedBotOwner(id, ctx)) {
    return { ok: false, reason: 'owner-only' }
  }

  const state = loadState(id)

  cleanupExpiredConversation(id, state)

  state.isOnline = true
  state.offlineSince = null

  saveState(state)

  return { ok: true, state: { ...state } }
}

export function saveStormAIConversation(
  botId,
  conversation,
  senderId = null
) {
  const id = normalizeBotId(botId)
  const state = loadState(id)

  if (!state.isOnline) return false

  if (!Array.isArray(conversation)) {
    throw new Error('Conversation must be an array')
  }

  const files = paths(id, senderId)

  writeJSON(files.conversation, {
    version: 1,
    updatedAt: Date.now(),
    messages: conversation
  })

  return true
}

export function getStormAIConversation(botId, senderId = null) {
  const id = normalizeBotId(botId)
  const state = loadState(id)

  cleanupExpiredConversation(id, state)

  if (!state.isOnline) return []

  const saved = readJSON(paths(id, senderId).conversation, null)

  return Array.isArray(saved?.messages)
    ? saved.messages
    : []
}

export function clearStormAIConversation(botId, senderId = null) {
  const files = paths(botId, senderId)

  try {
    fs.unlinkSync(files.conversation)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  return true
}
