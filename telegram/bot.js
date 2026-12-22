
 // ============================================
 // STORM CYBER MD - TELEGRAM BOT
 // DEVELOPED BY STORM X
 // ============================================


// ============================================
// IMPORTS
// ============================================

import 'dotenv/config'
import { Telegraf, Markup } from 'telegraf'
import { randomBytes } from 'node:crypto'
// Telegram command modules
import {
  sessionCommand,
  sessionActions
} from './session.js'

import {
  listCommand,
  listActions
} from './list.js'


// Telegram feature modules
import { createTelegramMenu } from './menu.js'
import {
  createTelegramJoin,
  registerTelegramJoinHandlers
} from './join.js'

import { registerPair } from './pair.js'
import { registerInfoCommands } from './info.js'
import {
  disconnectCommand,
  disconnectActions
} from './disconnect.js'


// ============================================
// TERMINAL COLORS
// ============================================

const R = '\x1b[0m'
const B = '\x1b[1m'
const C = '\x1b[36m'
const G = '\x1b[32m'
const Y = '\x1b[33m'
const Rd = '\x1b[31m'


// ============================================
// ENVIRONMENT CONFIGURATION
// ============================================

const BOT_TOKEN = process.env.TELEGRAM_TOKEN || ''


// ============================================
// TELEGRAM LINKS AND IDS
// ============================================

const GROUP_LINK = 'https://t.me/+8XJN9NgIoPM1MmQ0'
const CHANNEL_LINK = 'https://t.me/storm_cyber_md_channel'

const OWNER_LINK = 'https://t.me/STORMXSYRIX'
const CREATOR_LINK = 'https://t.me/STORMXSYRIX'

const GROUP_ID = '-1004481999858'
const CHANNEL_ID = '-1004422840019'


// ============================================
// GLOBAL DATABASES
// ============================================


// ============================================
// BASIC HELPERS
// ============================================

const delay = ms =>
  new Promise(resolve => setTimeout(resolve, ms))

const digits = value =>
  String(value || '').replace(/[^0-9]/g, '')

function cleanPhone(number) {
  let id = digits(number)

  if (id.startsWith('0')) {
    id = id.slice(1)
  }

  return id
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function toSmallCaps(text) {
  const map = {
    a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ',
    e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ',
    i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ',
    m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ',
    q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ',
    u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x',
    y: 'ʏ', z: 'ᴢ'
  }

  return String(text)
    .toLowerCase()
    .split('')
    .map(char => map[char] || char)
    .join('')
}

function doReply(ctx) {
  try {
    if (ctx.message) {
      return {
        reply_parameters: {
          message_id: ctx.message.message_id
        }
      }
    }
  } catch {}

  return {}
}


// ============================================
// RUNTIME
// ============================================

const startTime = Date.now()

function runtime() {
  let total = Math.floor((Date.now() - startTime) / 1000)

  const d = Math.floor(total / 86400)
  total %= 86400

  const h = Math.floor(total / 3600)
  total %= 3600

  const m = Math.floor(total / 60)
  const s = total % 60

  return { d, h, m, s }
}


// ============================================
// TELEGRAM BOT PROFILE PHOTO
// ============================================

async function getBotPhoto(ctx) {
  try {
    const me = await ctx.telegram.getMe()

    const photos = await ctx.telegram.getUserProfilePhotos(
      me.id
    )

    if (photos.total_count > 0) {
      return photos.photos[0][0].file_id
    }
  } catch {}

  return null
}


// ============================================
// JOIN SYSTEM
// ============================================

const { isJoined, sendJoinLock } = createTelegramJoin({
  Markup,
  GROUP_ID,
  CHANNEL_ID,
  GROUP_LINK,
  CHANNEL_LINK,
  toSmallCaps,
  doReply,
  getBotPhoto
})


// ============================================
// TELEGRAM MAIN MENU
// ============================================

const sendMainMenu = createTelegramMenu({
  Markup,
  GROUP_LINK,
  CHANNEL_LINK,
  OWNER_LINK,
  toSmallCaps,
  doReply,
  getBotPhoto
})


// ============================================
// START TELEGRAM BOT
// ============================================

async function startTelegram() {
  if (global.telegramBot) return global.telegramBot

  if (!BOT_TOKEN) {
    console.log(
      Y + '⚠️ TELEGRAM_TOKEN not set' + R
    )
    return null
  }

  const bot = new Telegraf(BOT_TOKEN)

  global.telegramBot = bot

  // ==========================================
  // PRIVATE-CHAT COMMAND HANDOFF
  // ==========================================

  const pendingHandoffs = new Map()

  async function resumeHandoff(ctx, payload) {
    if (ctx.chat?.type !== 'private' || !payload?.startsWith('handoff_')) {
      return false
    }

    const token = payload.slice('handoff_'.length)
    const item = pendingHandoffs.get(token)

    if (!item || item.expiresAt < Date.now()) {
      pendingHandoffs.delete(token)
      await ctx.reply('ᴛʜɪs ɪɴʙᴏx ʟɪɴᴋ ʜᴀs ᴇxᴘɪʀᴇᴅ. sᴇɴᴅ ᴛʜᴇ ᴄᴏᴍᴍᴀɴᴅ ᴀɢᴀɪɴ ɪɴ ᴛʜᴇ ɢʀᴏᴜᴘ.')
      return true
    }


    if (String(ctx.from?.id) !== item.senderId) {
      await ctx.reply('ᴛʜɪs ɪɴʙᴏx ʟɪɴᴋ ʙᴇʟᴏɴɢs ᴛᴏ ᴀɴᴏᴛʜᴇʀ ᴜsᴇʀ.')
      return true
    }

    // Consume the token only after verifying its owner.
    pendingHandoffs.delete(token)

    // Delete only the bot's group warning, after 3 seconds.
    if (item.warningMessageId) {
      setTimeout(async () => {
        try {
          await ctx.telegram.deleteMessage(
            item.groupChatId,
            item.warningMessageId
          )
        } catch {}
      }, 3000)
    }

    const command = item.commandText.match(
      /^\/[A-Za-z0-9_]+(?:@[A-Za-z0-9_]+)?/
    )

    if (!command) {
      await ctx.reply('ᴛʜᴇ ᴄᴏᴍᴍᴀɴᴅ ᴄᴏᴜʟᴅ ɴᴏᴛ ʙᴇ ʀᴇsᴜᴍᴇᴅ. sᴇɴᴅ ɪᴛ ᴀɢᴀɪɴ ʜᴇʀᴇ.')
      return true
    }

    const syntheticMessage = {
      message_id: ctx.message.message_id,
      from: ctx.from,
      chat: ctx.chat,
      date: Math.floor(Date.now() / 1000),
      text: item.commandText,
      entities: [{
        offset: 0,
        length: command[0].length,
        type: 'bot_command'
      }]
    }

    try {
      await bot.handleUpdate({
        update_id: Date.now(),
        message: syntheticMessage
      })
    } catch {
      await ctx.reply('ᴛʜᴇ ᴄᴏᴍᴍᴀɴᴅ ᴄᴏᴜʟᴅ ɴᴏᴛ ʙᴇ ʀᴇsᴜᴍᴇᴅ. sᴇɴᴅ ɪᴛ ᴀɢᴀɪɴ ʜᴇʀᴇ.')
    }

    return true
  }

  // Intercept group and channel commands before command handlers.
  bot.use(async (ctx, next) => {
    const chatType = ctx.chat?.type

    if (!['group', 'supergroup', 'channel'].includes(chatType)) {
      return next()
    }

    const incoming = ctx.message || ctx.channelPost
    const commandText = incoming?.text || ''

    const command = commandText.match(
      /^\/[A-Za-z0-9_]+(?:@[A-Za-z0-9_]+)?(?=\s|$)/
    )

    if (!command) return next()

    const commandName = command[0]
      .slice(1)
      .split('@')[0]
      .toLowerCase()

    const allowedCommands = new Set([
      'start',
      'pair',
      'disconnect',
      'list',
      'session',
      'runtime',
      'dev'
    ])

    if (!allowedCommands.has(commandName)) return

    // Channel posts may not identify the human author.
    // Therefore, channel commands are never auto-resumed.
    let token = null

    if (chatType !== 'channel' && ctx.from?.id != null) {
      token = randomBytes(18).toString('base64url')

      pendingHandoffs.set(token, {
        senderId: String(ctx.from.id),
        commandText,
        groupChatId: ctx.chat.id,
        warningMessageId: null,
        expiresAt: Date.now() + 5 * 60 * 1000
      })
    }

    // Clear expired tokens.
    for (const [key, value] of pendingHandoffs) {
      if (value.expiresAt < Date.now()) {
        pendingHandoffs.delete(key)
      }
    }

    try {
      const username = bot.botInfo?.username ||
        (await ctx.telegram.getMe()).username

      const inboxUrl = token
        ? `https://t.me/${username}?start=handoff_${token}`
        : `https://t.me/${username}`

      const warningText = chatType === 'channel'
        ? 'ᴛʜɪs ᴄᴏᴍᴍᴀɴᴅ ɪs ᴏɴʟʏ ᴜsᴇᴅ ɪɴ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛs.\nsᴇɴᴅ ᴛʜᴇ ᴄᴏᴍᴍᴀɴᴅ ᴘʀɪᴠᴀᴛᴇʟʏ ᴛᴏ ʀᴜɴ ɪᴛ.'
        : 'ᴛʜɪs ᴄᴏᴍᴍᴀɴᴅ ɪs ᴏɴʟʏ ᴜsᴇᴅ ɪɴ ᴘʀɪᴠᴀᴛᴇ ᴄʜᴀᴛs.'

      const warning = await ctx.reply(warningText, {
        reply_parameters: {
          message_id: incoming.message_id
        },
        reply_markup: {
          inline_keyboard: [[{
            text: 'ᴏᴘᴇɴ ɪɴʙᴏx',
            url: inboxUrl
          }]]
        }
      })

      if (token) {
        const saved = pendingHandoffs.get(token)
        if (saved) saved.warningMessageId = warning.message_id
      }
    } catch {
      if (token) pendingHandoffs.delete(token)
      console.error('[Telegram] Could not send private-chat warning.')
    }

    // Never pass group/channel commands to normal command handlers.
  })


  // ==========================================
  // PRIVATE MEMBERSHIP GUARD
  // ==========================================

  bot.use(async (ctx, next) => {
    if (ctx.chat?.type !== 'private') return next()

    const callbackData = ctx.callbackQuery?.data || ''
    const isJoinAction = ['verify_join', 'start_menu'].includes(callbackData)

    const messageText = ctx.message?.text || ''
    const isStartCommand = /^\/start(?:@\w+)?(?:\s|$)/i.test(messageText)
    const isCommand = /^\/[A-Za-z0-9_]+(?:@\w+)?(?:\s|$)/.test(messageText)

    if (isJoinAction || isStartCommand) return next()
    if (!isCommand && !ctx.callbackQuery) return next()

    if (!(await isJoined(ctx))) {
      if (ctx.callbackQuery) {
        try {
          await ctx.answerCbQuery(
            'Please join all required destinations first.',
            { show_alert: true }
          )
        } catch {}
      }

      return sendJoinLock(ctx)
    }

    return next()
  })


  // ==========================================
  // JOIN HANDLERS
  // ==========================================

  registerTelegramJoinHandlers(bot, {
    resumeHandoff,
    Markup,
    GROUP_LINK,
    CHANNEL_LINK,
    toSmallCaps,
    doReply,
    getBotPhoto,
    isJoined,
    sendJoinLock,
    sendMainMenu
  })


  // ==========================================
  // PAIRING COMMANDS
  // ==========================================

  registerPair(bot, {
    Markup,
    cleanPhone,
    toSmallCaps,
    doReply,
    escapeHtml,
    isJoined,
    sendJoinLock
  })


  // ==========================================
  // INFORMATION COMMANDS
  // ==========================================

  registerInfoCommands(bot, {
    Markup,
    OWNER_LINK,
    toSmallCaps,
    doReply,
    delay,
    runtime,
    isJoined,
    sendJoinLock
  })


  // ==========================================
  // SESSION COMMANDS
  // ==========================================

  bot.command('session', sessionCommand)
  bot.command('list', listCommand)

  bot.command('disconnect', disconnectCommand)


  // ==========================================
  // SESSION BUTTON HANDLERS
  // ==========================================

  bot.action(/^sess_/, sessionActions)
  bot.action(/^list_/, listActions)
  bot.action(/^disc_/, disconnectActions)

  bot.action('back_list', async ctx => {
    try {
      return await listActions(ctx)
    } catch {
      return await sessionActions(ctx)
    }
  })

  bot.action(/^reconnect_/, listActions)


  // ==========================================
  // TEXT HANDLER
  // ==========================================

  bot.on('text', async ctx => {
    if (ctx.message.text.startsWith('/')) return

    if (
      ctx.chat?.type === 'private' &&
      !await isJoined(ctx)
    ) {
      return sendJoinLock(ctx)
    }
  })


  // ==========================================
  // BOT STARTUP
  // ==========================================

  try {
    await bot.launch()

    console.log(
      G + B + '🎉 TELEGRAM BOT IS RUNNING' + R
    )

    return bot
  } catch (e) {
    global.telegramBot = null
    throw e
  }
}


// ============================================
// EXPORT
// ============================================

export { startTelegram }

