import fs from 'node:fs'
import { buildCtx } from './context.js'
import { handleAIResponder } from '../whatsapp/aiResponder.js'
import { handleStormAIControl } from '../whatsapp/storm-ai/control.js'
import { handleStormAI } from '../whatsapp/storm-ai/assistant.js'
import { getCommand } from './loader.js'

import { trackAdmin } from '../src/database/admintracker.js'

import {
  handleAntibot
} from '../whatsapp/antibot.js'

import {
  handleAntilink
} from '../whatsapp/antilink.js'

import { handleAntilink2 } from '../whatsapp/antilink2.js'

import {
  handleAntibug
} from '../whatsapp/antibug.js'

import {
  handleAntidelete,
  saveMessageCache
} from '../whatsapp/antidelete.js'

import {
  handleAntigroupmention
} from '../whatsapp/antigroupmention.js'

import {
  handleWarnReminder
} from '../whatsapp/warn.js'

import { isGroupLocked } from '../whatsapp/grouplock.js'
import {
  handleAutoViewButton,
  handleAutoViewStatus,
  initializeAutoView
} from '../whatsapp/autoview.js'

import {
  handleAntiGroupStatus,
  handleGroupStatusModeration
} from '../whatsapp/antigroupstatus.js'


// Prevent a slow moderation handler from blocking commands forever.
const GATE_TIMEOUT_MS = 4000

async function runGate(name, fn) {
  let timer

  try {
    const result = await Promise.race([
      Promise.resolve().then(fn),

      new Promise(resolve => {
        timer = setTimeout(() => {
          console.warn(`[Handler] ${name} timed out; continuing`)
          resolve(false)
        }, GATE_TIMEOUT_MS)
      })
    ])

    return Boolean(result)
  } catch (error) {
    console.error(`[Handler] ${name} failed:`, error.message)
    return false
  } finally {
    if (timer) clearTimeout(timer)
  }
}


// Read function parameter names to distinguish legacy commands.
function getParamNames(fn) {
  try {
    const source = Function.prototype.toString.call(fn)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '')

    const match =
      source.match(/^[^(]*\(([^)]*)\)/) ||
      source.match(/^\s*([A-Za-z_$][\w$]*)\s*=>/)

    if (!match) return []

    return match[1]
      .split(',')
      .map(value => value.trim().replace(/=.*$/, '').trim())
      .filter(Boolean)
  } catch {
    return []
  }
}


function isChatParameter(name) {
  return /^(from|jid|chat|to|remoteJid)$/i.test(name || '')
}


// Run commands using their original argument style.
async function executeCommand(plugin, sock, ctx) {
  const fn = plugin.execute

  if (typeof fn !== 'function') return

  const length = fn.length
  const params = getParamNames(fn)
  const secondParam = params[1] || ''
  const thirdParam = params[2] || ''

  const m = ctx.m
  const rawMsg = ctx.msg
  const args = ctx.args

  // Style 1: execute(ctx)
  if (length <= 1) {
    return fn({
      ...ctx,
      sock,
      msg: m,
      m,
      from: ctx.chat,
      chat: ctx.chat,
      args,
      reply: m.reply
    })
  }

  // Style 2: execute(sock, from, msg)
  // Style 3: execute(sock, from, msg, args)
  if (isChatParameter(secondParam)) {
    if (length >= 4) {
      return fn(sock, ctx.chat, rawMsg, args, ctx)
    }

    return fn(sock, ctx.chat, rawMsg, ctx)
  }

  // Style 4: execute(sock, m)
  if (length === 2) {
    return fn(sock, m, ctx)
  }

  // Context-style commands: execute(sock, m, ctx)
  if (/^(ctx|context)$/i.test(thirdParam)) {
    return fn(sock, m, ctx)
  }

  // Argument-style commands: execute(sock, m, args[, ctx])
  return fn(sock, m, args, ctx)
}


// Handle one incoming WhatsApp message.
export async function handleMessage(
  sock,
  msg,
  isSubBotSession = false,
  msgCache = new Map()
) {
  try {
    if (!msg?.message) return

    // Handle autoview menu selections before normal command processing.
    const autoViewHandled = await handleAutoViewButton(
      sock,
      msg,
      isSubBotSession
    )

    if (autoViewHandled) return

    if (msg.key?.remoteJid === 'status@broadcast') return

    const ctx = await buildCtx(sock, msg, isSubBotSession)

    // Silently ignore users banned from this connected bot.
    if (
      !msg.key?.fromMe &&
      !ctx.isDevOwner &&
      !ctx.isSudo &&
      !ctx.isOwner &&
      !ctx.isSubBotOwner
    ) {
      try {
        const banFile = './src/database/banned.json'
        if (fs.existsSync(banFile)) {
          const bans = JSON.parse(fs.readFileSync(banFile, 'utf8'))
          const senderDigits = String(ctx.senderNum || '').replace(/\\D/g, '')
          const currentBot = String(ctx.botIdNum || '').replace(/\\D/g, '')

          const banned = Array.isArray(bans) && bans.some(entry => {
            const bannedDigits = String(entry?.jid || '').replace(/\\D/g, '')
            const entryBot = String(entry?.botId || '').replace(/\\D/g, '')
            return Boolean(
              senderDigits &&
              currentBot &&
              bannedDigits === senderDigits &&
              (!entryBot || entryBot === currentBot)
            )
          })

          if (banned) return
        }
      } catch (error) {
        console.error('[BAN CHECK] Failed:', error.message)
      }
    }

    // Per-bot AutoReact: incoming WhatsApp messages only.
    try {
      if (!msg.key?.fromMe && ctx.botIdNum) {
        const file = `./database/autoreact_${ctx.botIdNum}.json`
        if (fs.existsSync(file)) {
          const setting = JSON.parse(fs.readFileSync(file, 'utf8'))
          if (setting.enabled === true) {
            const emojis = ["⏳️", "🔥", "🌑", "⚡️", "☄️", "🔸️", "🔶️", "🥺", "🤖", "✨"]
            const emoji = emojis[Math.floor(Math.random() * emojis.length)]
            await sock.sendMessage(ctx.from, {
              react: { text: emoji, key: msg.key }
            })
          }
        }
      }
    } catch (error) {
      console.error('[AutoReact] Failed:', error.message)
    }


    // Search2 number reply (1-10)
    //if (await handleSearchReply(sock, ctx.m)) return

    // Special temporary group lock.
    if (
      ctx.isGroup &&
      ctx.isSenderAdmin &&
      isGroupLocked(ctx.botIdNum, ctx.from)
    ) {
      const allowedUnlock =
        ctx.rawCmd === 'unmute2' &&
        (ctx.isOwner || ctx.isDevOwner)

      if (!allowedUnlock) {
        try {
          await sock.sendMessage(ctx.from, {
            delete: msg.key
          })
        } catch (error) {
          console.error('[GROUP LOCK] Message delete failed:', error.message)
        }

        return
      }
    }




    const {
      from,
      sender,
      senderNum,
      botIdNum,
      body,
      prefix,
      isGroup,
      isCmd,
      rawCmd,
      args,
      commandMode
    } = ctx

    // Antidelete and message cache.
    const deletedHandled = await handleAntidelete(
      sock,
      msg,
      from,
      botIdNum,
      msgCache
    )

    if (deletedHandled) return

    await saveMessageCache(
      msg,
      from,
      sender,
      msgCache,
      sock
    )


    // Preserve self and inbox modes.
    if (
      commandMode === 'self' ||
      commandMode === 'inbox'
    ) {
      if (senderNum !== botIdNum) return
    }


    // Preserve private mode and sudo permissions.
    if (commandMode === 'private') {
      const allowed =
        senderNum === botIdNum ||
        ctx.isSudo ||
        ctx.isDevOwner

      if (!allowed) return
    }


    // Autotyping.
    try {
      const typing = JSON.parse(
        await import('node:fs').then(({ default: fs }) =>
          fs.existsSync(`./database/autotyping_${botIdNum}.json`)
            ? fs.readFileSync(
                `./database/autotyping_${botIdNum}.json`,
                'utf8'
              )
            : '{}'
        )
      )

      if (
        typing?.enabled &&
        !(global.ghostMode && isSubBotSession)
      ) {
        sock.sendPresenceUpdate('composing', from).catch(() => {})
      }
    } catch {}


    // Admin tracking.
    try {
      trackAdmin({
        chat: from,
        sender,
        isGroup,
        body,
        type: Object.keys(msg.message)[0]
      })
    } catch (error) {
      console.log('[Handler] trackAdmin:', error.message)
    }


    // Existing group protection handlers.
    if (isGroup) {
      await runGate(
        'antibot',
        () => handleAntibot(
          sock,
          from,
          sender,
          body,
          botIdNum
        )
      )

      await runGate(
        'antigroupmention',
        () => handleAntigroupmention(
          sock,
          from,
          sender,
          body,
          botIdNum,
          msg,
          isGroup
        )
      )

      const link2Handled = await handleAntilink2(sock, ctx)

      if (link2Handled) return

      const linkHandled = await runGate(
        'antilink',
        () => handleAntilink(
          sock,
          from,
          sender,
          body,
          botIdNum,
          msg
        )
      )

      if (linkHandled) return

      const bugHandled = await runGate(
        'antibug',
        () => handleAntibug(
          sock,
          from,
          sender,
          body,
          botIdNum,
          msg,
          prefix
        )
      )

      if (bugHandled) return

      await runGate(
        'warn',
        () => handleWarnReminder(
          sock,
          from,
          sender,
          body,
          botIdNum,
          msg,
          prefix,
          isGroup
        )
      )
    }


    // Independent STORM AI owner controls and conversation engine.
    const stormControl = await handleStormAIControl(ctx)
    if (stormControl.handled) return

    if (stormControl.online) {
      const stormHandled = await handleStormAI(ctx)
      if (stormHandled) return
    }

    // Existing AI replies: private autoreply and tagged group chatbot.
    const isActualCommand = prefix
      ? Boolean(isCmd && rawCmd)
      : Boolean(isCmd && rawCmd && getCommand(rawCmd))

    const aiHandled = await handleAIResponder({
      ...ctx,
      isActualCommand
    })

    if (aiHandled) return

    // Ignore normal messages that are not commands.
    if (!body || !isCmd || !rawCmd) return

    const plugin = getCommand(rawCmd)

    if (!plugin) {
      console.log(
        `[CMD] Unknown: ${prefix}${rawCmd} from ${senderNum}`
      )
      return
    }


    // Permission checks.
    const hasSudo =
      ctx.isOwner ||
      ctx.isSubBotOwner ||
      ctx.isSudo ||
      ctx.isDevOwner

    if (plugin.devOnly && !ctx.isDevOwner) {
      return ctx.reply('⛔ This command is reserved for the developer.')
    }

    if (plugin.ownerOnly && !hasSudo) {
      return ctx.reply('⛔ This command is reserved for the bot owner.')
    }

    if (plugin.groupOnly && !isGroup) {
      return ctx.reply('❌ This command can only be used in groups.')
    }

    if (plugin.privateOnly && isGroup) {
      return ctx.reply('❌ This command can only be used in private chat.')
    }

    if (plugin.adminOnly && !ctx.isSenderAdmin && !hasSudo) {
      return ctx.reply('❌ Group admins only.')
    }

    if (plugin.botAdminNeeded && !ctx.isBotAdmin) {
      return ctx.reply('❌ Make me a group admin first.')
    }




    try {
      await executeCommand(plugin, sock, ctx)

    } catch (error) {
      console.error(`[CMD] EXEC FAIL ${rawCmd}`)
      console.error(error.stack || error)

      try {
        await ctx.reply(
          `❌ Command error: ${error.message.slice(0, 100)}`
        )
      } catch {}
    }

  } catch (error) {
    if (error?.transient) return

    console.error(
      '[Handler] Error:',
      error?.stack || error?.message || String(error)
    )
  }
}


// Create a message listener for main bots and subbots.

export function createMessageHandler(
  sock,
  isSubBotSession = false
) {
  // Keep one cache for this WhatsApp socket.
  const msgCache = sock._stormAntideleteCache ||
    new Map()

  sock._stormAntideleteCache = msgCache

  // Baileys sends deleted-message events through messages.update.
  if (sock.ev && !sock._stormAntideleteUpdateAttached) {
    sock._stormAntideleteUpdateAttached = true

    sock.ev.on('messages.update', async (updates = []) => {
      for (const item of updates) {
        try {
          const update = item?.update
          // Process only actual revoke events.


          if (Number(update?.messageStubType) !== 1) continue

          const deletedKey = item?.key
          const revokeKey = update?.key

          const remoteJid =
            deletedKey?.remoteJid ||
            revokeKey?.remoteJid

          if (
            !deletedKey?.id ||
            !revokeKey ||
            !String(remoteJid || '').endsWith('@g.us')
          ) continue

          const botIdNum = String(
            sock.user?.id ||
            sock.user?.jid ||
            sock._sessionPhone ||
            ''
          )
            .split('@')[0]
            .split(':')[0]
            .replace(/\D/g, '')

          // Convert the update into the format
          // already understood by handleAntidelete().
          const syntheticMessage = {
            key: revokeKey,
            message: {
              protocolMessage: {
                type: 0,
                key: deletedKey
              }
            }
          }

          await handleAntidelete(
            sock,
            syntheticMessage,
            remoteJid,
            botIdNum,
            msgCache
          )
        } catch (error) {
          console.error(
            '[ANTIDELETE UPDATE]',
            error.message
          )
        }
      }
    })
  }

  initializeAutoView(sock)

  return async (event = {}) => {
    const messages = event.messages || []
    const eventType = event.type

    for (const msg of messages) {
      const scanGroupStatus = (value, depth = 0) => {
        if (!value || typeof value !== 'object' || depth > 8) return false
        if (Buffer.isBuffer(value)) return false

        if (
          value.contextInfo?.isGroupStatus === true ||
          value.groupStatusMessageV2 ||
          value.groupStatusMessage
        ) return true

        return Object.values(value).some(item =>
          scanGroupStatus(item, depth + 1)
        )
      }

      if (
        msg.key?.remoteJid?.endsWith('@g.us') &&
        scanGroupStatus(msg.message)
      ) {
        const author = msg.key?.participant || 'unknown'
        const statusContent =
          msg.message?.groupStatusMessageV2 ||
          msg.message?.groupStatusMessage ||
          msg.message

        console.log('[GROUP STATUS STRUCTURE]', JSON.stringify({
          messageTypes: Object.keys(msg.message || {}),
          statusTypes: Object.keys(statusContent || {}),
          innerMessageTypes: Object.keys(statusContent?.message || {}),
          innerMessageFields: Object.keys(
            statusContent?.message?.imageMessage || {}
          ),
          contextInfoFields: Object.keys(
            statusContent?.message?.imageMessage?.contextInfo || {}
          ),
          isGroupStatus:
            statusContent?.message?.imageMessage?.contextInfo?.isGroupStatus ?? null,
          attributionInfo: (
            statusContent?.message?.imageMessage?.contextInfo?.statusAttributions || []
          ).map(item => ({
            fields: Object.keys(item || {}),
            groupStatusFields: Object.keys(item?.groupStatus || {}),
            groupStatusValueTypes: Object.fromEntries(
              Object.entries(item?.groupStatus || {}).map(([key, value]) => [
                key,
                Array.isArray(value) ? 'array' : typeof value
              ])
            )
          })),
          participantIsLid: author.endsWith('@lid')
        }, null, 2))

        await handleGroupStatusModeration(sock, msg, eventType)
      }
      if (msg.key?.remoteJid === 'status@broadcast') {
        await handleAntiGroupStatus(sock, msg, eventType, isSubBotSession)

        await handleAutoViewStatus(
          sock,
          msg,
          isSubBotSession,
          eventType
        )
        continue
      }

      handleMessage(
        sock,
        msg,
        isSubBotSession,
        msgCache
      ).catch(error => {
        console.error(
          '[Handler] Message processing error:',
          error.message
        )
      })
    }
  }
}

export default handleMessage
