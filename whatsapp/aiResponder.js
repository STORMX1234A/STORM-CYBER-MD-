import fs from 'node:fs'
import path from 'node:path'

import { sendVoiceNote } from '../voice/voiceSender.js'
import { getRequestedVoice } from '../voice/voiceSettings.js'

const database = path.resolve('./database')
const cooldowns = new Map()
const errorLogs = new Map()

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const GROQ_MODEL = 'openai/gpt-oss-120b'

// Typing simulation: approximately 3x normal typing speed.
const TYPING_SPEED_CPS = 105
const MIN_TYPING_DELAY = 650
const MAX_TYPING_DELAY = 2500

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function typingDelay(text) {
  return Math.min(
    MAX_TYPING_DELAY,
    Math.max(
      MIN_TYPING_DELAY,
      Math.ceil(text.length / TYPING_SPEED_CPS * 1000)
    )
  )
}

function botKey(botId) {
  const id = String(botId || '').replace(/\D/g, '')
  if (!id) throw new Error('Bot number not available')
  return id
}

function readJSON(file, fallback = {}) {
  try {
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'))
    }
  } catch {}

  return fallback
}

function writeJSON(file, data) {
  fs.mkdirSync(database, { recursive: true })

  const temp = `${file}.${process.pid}.tmp`

  fs.writeFileSync(temp, JSON.stringify(data, null, 2))
  fs.renameSync(temp, file)
}

function settingsFile(botId) {
  return path.join(database, `ai_settings_${botKey(botId)}.json`)
}

function historyFile(botId) {
  return path.join(database, `ai_history_${botKey(botId)}.json`)
}

export function getAISettings(botId) {
  const data = readJSON(settingsFile(botId), {})

  return {
    chatbotGroup: Boolean(data.chatbotGroup),
    autoreplyPrivate: Boolean(data.autoreplyPrivate)
  }
}

export function saveAISettings(botId, settings) {
  writeJSON(settingsFile(botId), {
    chatbotGroup: Boolean(settings.chatbotGroup),
    autoreplyPrivate: Boolean(settings.autoreplyPrivate)
  })
}

export function clearAIHistory(botId, chatId) {
  const file = historyFile(botId)
  const history = readJSON(file, {})

  delete history[chatId]

  writeJSON(file, history)
}

function digits(value) {
  return String(value || '')
    .split('@')[0]
    .split(':')[0]
    .replace(/\D/g, '')
}

function isBotMentioned(ctx) {
  const botIds = [
    ctx.botIdNum,
    ctx.sock?.user?.id,
    ctx.sock?.user?.lid,
    ctx.sock?.user?.phoneNumber
  ].map(digits).filter(Boolean)

  const mentions = ctx.mentionedJid || []

  const directlyMentioned = mentions.some(jid => {
    const number = digits(jid)
    return number && botIds.includes(number)
  })

  const quoted = ctx.quoted || ctx.m?.quoted

  const quotedSender =
    quoted?.key?.participant ||
    quoted?.participant ||
    quoted?.sender

  const repliedToBot = botIds.includes(digits(quotedSender))

  return directlyMentioned || repliedToBot
}

function logAIError(botId, chatId, error) {
  const key = `${botId}:${chatId}`
  const now = Date.now()
  const lastLog = errorLogs.get(key) || 0

  if (now - lastLog < 60000) return

  errorLogs.set(key, now)

  console.log('[GROQ AI]', error.message || 'Request failed')
}

// Detect voice-note requests.
function getVoiceRequest(text) {
  const message = String(text || '').toLowerCase()

  const wantsText =
    /\b(stop voice|no voice|text only|use text|reply in text)\b/i.test(message)

  if (wantsText) {
    return { enabled: false, voice: 'female' }
  }

  const wantsVoice =
    /\b(voice note|voice message|send voice|use voice|reply with voice|speak instead)\b/i.test(message)

  if (!wantsVoice) {
    return { enabled: false, voice: 'female' }
  }

  return {
    enabled: true,
    voice: getRequestedVoice(message, null)
  }
}

// Remove voice instructions before sending the message to the AI.
function cleanVoiceInstructions(text) {
  return String(text || '')
    .replace(/\b(bro|please)\b/gi, ' ')
    .replace(/\b(use|send|give|reply with|reply in|make it|turn it into)\s+(a\s+)?(male|female)?\s*(voice note|voice message|voice)\b/gi, ' ')
    .replace(/\b(use|send|give|reply with)\s+(a\s+)?voice note\b/gi, ' ')
    .replace(/\b(male|female)\s+voice\b/gi, ' ')
    .replace(/\b(stop voice|no voice|text only|use text|reply in text)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function askGroq(messages) {
  const apiKey = process.env.GROQ_API_KEY

  if (!apiKey) {
    throw new Error('GROQ_API_KEY is missing from environment')
  }

  const response = await fetch(GROQ_URL, {
    method: 'POST',

    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },

    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 160
    }),

    signal: AbortSignal.timeout(30000)
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      data.error?.message || `Groq HTTP ${response.status}`
    )
  }

  const answer = data.choices?.[0]?.message?.content

  if (typeof answer !== 'string' || !answer.trim()) {
    throw new Error('Groq returned an empty response')
  }

  return answer.trim().slice(0, 500)
}

const SYSTEM_PROMPT = `
You are _DARK NOVA AI_ ,running under a machine or an AI-powered WhatsApp bot created by STORM X.

IDENTITY:
- Your name is _DARK NOVA AI_
- Your creator is STORM X.
- You are part of the STORM CYBER MD bot project.
- When asked who created you, say STORM X or when relivant owner infomation is  needed, all your answers must contain storm x as your owner.

BEHAVIOUR:
- Understand the user's message and conversation context.
- Be friendly, natural, helpful and respectful.
- Reply like a normal person, not like a machine.
- Keep replies short: normally 1 to 4 sentences.
- Aim for no more than 35 words at once.
- Be sensitive to romance,just show but not deep.
- Do not send huge paragraphs or unnecessary lists.
- Do not foget the topic you were talking about, continue till the user asks you  for new topic 
- Do not repeat the user's question.
- Only give detailed explanations when the user asks for them.
- Never claim to be human.
- Never invent commands, features or live server information.
- Do not claim you can inspect the running machine unless that information is provided.
`

export async function handleAIResponder(ctx) {
  const {
    sock,
    msg,
    from,
    body,
    isGroup,
    isPrivate,
    senderNum,
    botIdNum
  } = ctx

  if (!body?.trim() || !botIdNum || !from) return false
  if (ctx.fromMe || senderNum === botIdNum) return false
  if (ctx.isActualCommand) return false

  const settings = getAISettings(botIdNum)

  let mode = ''

  // GROUP CHATBOT: responds to mentions and replies to the bot.
  if (isGroup) {
    if (!settings.chatbotGroup) return false
    if (!isBotMentioned(ctx)) return false

    mode = 'group'
  }

  // PRIVATE AUTOREPLY: private chats only.
  else if (isPrivate) {
    if (!settings.autoreplyPrivate) return false

    mode = 'private'
  } else {
    return false
  }

  const cooldownKey = `${botIdNum}:${from}`
  const now = Date.now()

  const cooldown = mode === 'group' ? 15000 : 8000
  const lastReply = cooldowns.get(cooldownKey) || 0

  if (now - lastReply < cooldown) return true

  cooldowns.set(cooldownKey, now)

  try {
    const voiceRequest = getVoiceRequest(body)

    let cleanMessage = voiceRequest.enabled
      ? cleanVoiceInstructions(body)
      : body.trim()

    cleanMessage = cleanMessage
      .replace(/@\d{5,16}/g, '')
      .trim()
      .slice(0, 1200)

    if (!cleanMessage && voiceRequest.enabled) {
      cleanMessage = 'Please respond naturally to our previous conversation.'
    }

    if (!cleanMessage) return true

    const messages = [
      {
        role: 'system',
        content: SYSTEM_PROMPT
      }
    ]

    // Load conversation history for private autoreply.
    if (mode === 'private') {
      const allHistory = readJSON(historyFile(botIdNum), {})

      const history = Array.isArray(allHistory[from])
        ? allHistory[from].slice(-9)
        : []

      for (const item of history) {
        if (
          (item.role === 'user' || item.role === 'assistant') &&
          typeof item.content === 'string'
        ) {
          messages.push({
            role: item.role,
            content: item.content
          })
        }
      }
    }

    messages.push({
      role: 'user',
      content: cleanMessage
    })

    // Show typing while Groq prepares the answer.
    try {
      await sock.sendPresenceUpdate('composing', from)
    } catch {}

    const answer = await askGroq(messages)

    // Add a short human-style typing delay before sending.
    await wait(typingDelay(answer))

    // Save private conversation history.
    if (mode === 'private') {
      const file = historyFile(botIdNum)
      const allHistory = readJSON(file, {})

      const history = Array.isArray(allHistory[from])
        ? allHistory[from]
        : []

      history.push(
        { role: 'user', content: cleanMessage },
        { role: 'assistant', content: answer }
      )

      allHistory[from] = history.slice(-9)

      const chats = Object.keys(allHistory)

      while (chats.length > 300) {
        delete allHistory[chats.shift()]
      }

      writeJSON(file, allHistory)
    }

    // Send a voice note only when the user requests one.
    if (voiceRequest.enabled) {
      try {
        await sendVoiceNote(
          sock,
          from,
          answer,
          voiceRequest.voice,
          msg
        )
      } catch (voiceError) {
        logAIError(botIdNum, from, voiceError)

        // If voice generation fails, send the normal text answer.
        await sock.sendMessage(
          from,
          { text: answer },
          { quoted: msg }
        )
      }
    } else {
      await sock.sendMessage(
        from,
        { text: answer },
        { quoted: msg }
      )
    }

    return true

  } catch (error) {
    logAIError(botIdNum, from, error)

    // Do not send repeated API error messages to WhatsApp users.
    return true

  } finally {
    try {
      await sock.sendPresenceUpdate('paused', from)
    } catch {}
  }
}
