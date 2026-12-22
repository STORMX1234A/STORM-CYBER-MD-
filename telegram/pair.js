// =======================================
// STORM CYBER MD - TELEGRAM PAIRING
// Uses Central API. No direct WhatsApp access.
// =======================================

import {
  getLocalPhoneOwner,
  registerLocalPhoneOwner
} from '../local-system/store.js'
import { randomBytes } from 'node:crypto'

export function registerPair(bot, {
  Markup,
  cleanPhone,
  toSmallCaps,
  doReply,
  escapeHtml,
  isJoined,
  sendJoinLock
}) {
  const pendingTelegramPairs = new Map()
  const copyTokens = new Map()

  function finishPendingPair(number) {
    const pending = pendingTelegramPairs.get(number)

    if (pending?.timer) {
      clearTimeout(pending.timer)
    }

    pendingTelegramPairs.delete(number)
  }

  function watchPendingPair(number, telegramId) {
    finishPendingPair(number)

    const timer = setTimeout(() => {
      const pending = pendingTelegramPairs.get(number)

      if (pending?.timer !== timer) return

      pendingTelegramPairs.delete(number)

      console.log(
        `[Telegram] Pair code display expired for ${number}.`
      )
    }, 60 * 1000)

    timer.unref?.()

    pendingTelegramPairs.set(number, {
      timer,
      telegramId,
      phase: 'code',
      startedAt: Date.now()
    })
  }

  bot.command('pair', async ctx => {
    if (
      ctx.chat?.type === 'private' &&
      !await isJoined(ctx)
    ) {
      return sendJoinLock(ctx)
    }

    const raw = ctx.message?.text?.split(/\s+/)[1] || ''
    const number = cleanPhone(raw)
    const telegramId = String(ctx.from?.id || '')
    const validExample = '256766233041'

    if (
      !number ||
      number.length < 10 ||
      number.length > 15
    ) {
      return ctx.reply(
        `${toSmallCaps('❌ INVALID NUMBER! USE COUNTRY CODE, NO +, NO SPACES.')}

ℹ️ /pair ${validExample}

${toSmallCaps('EXAMPLES:')}
2567xxxxxxxx
2547xxxxxxxx
23480xxxxxxxx
1212xxxxxxx
9198xxxxxxxx`,
        doReply(ctx)
      )
    }

    if (
      /(\d)\1{7,}/.test(number) ||
      /12345678|00000000|11111111|xxxx/i.test(raw)
    ) {
      return ctx.reply(
        toSmallCaps(
          `❌ FAKE NUMBER DETECTED. EX: /pair ${validExample}`
        ),
        doReply(ctx)
      )
    }

    if (
      number.startsWith('256') &&
      number.length !== 12
    ) {
      return ctx.reply(
        toSmallCaps(
          `❌ UG NUMBER MUST BE 12 DIGITS. EX: /pair ${validExample}`
        ),
        doReply(ctx)
      )
    }

    if (!/^[0-9]{1,128}$/.test(telegramId)) {
      return ctx.reply(
        '❌️ ғᴀɪʟᴇᴅ ᴛᴏ ɢᴇɴᴇʀᴀᴛᴇ ᴛʜᴇ ᴘᴀɪʀɪɴɢ ᴄᴏᴅᴇ.ᴛʀʏ ᴀɢᴀɪɴ ʟᴀᴛᴇʀ',
        doReply(ctx)
      )
    }

    const currentOwner = getLocalPhoneOwner(number)
    if (currentOwner && (
      currentOwner.owner_type !== 'telegram' ||
      currentOwner.owner_id !== telegramId
    )) {
      return ctx.reply(
        toSmallCaps('❌ THIS NUMBER IS ALREADY OWNED BY ANOTHER ACCOUNT.'),
        doReply(ctx)
      )
    }

    const existingPending = pendingTelegramPairs.get(number)

    if (existingPending) {
      const age = Date.now() - existingPending.startedAt
      const limit = existingPending.phase === 'requesting'
        ? 160000
        : 60000

      if (age >= limit) {
        finishPendingPair(number)
      } else {
        return ctx.reply(
          toSmallCaps(
            `⏳ ${number} IS ALREADY PAIRING. WAIT FOR THE CURRENT REQUEST TO FINISH.`
          ),
          doReply(ctx)
        )
      }
    }

    // Prevent duplicate requests while Central API is processing.
    pendingTelegramPairs.set(number, {
      timer: null,
      telegramId,
      phase: 'requesting',
      startedAt: Date.now()
    })

    let statusMsg = null

    try {
      statusMsg = await ctx.reply(
        '⏳️ʀᴇǫᴜᴇsᴛɪɴɢ ʏᴏᴜʀ ᴘᴀɪʀɪɴɢ ᴄᴏᴅᴇ...',
        doReply(ctx)
      )

      if (typeof global.requestPairFromEngine !== 'function') {
        throw new Error('WHATSAPP_PAIR_ENGINE_UNAVAILABLE')
      }

      const code = await global.requestPairFromEngine(number, {
        onConnected: lease => {
          if (
            !lease?.token ||
            !lease?.serverId ||
            lease.lost ||
            lease.released ||
            !Number.isFinite(lease.expiresAt) ||
            lease.expiresAt <= Date.now()
          ) {
            throw new Error('LOCAL_PHONE_LEASE_MISSING')
          }
          registerLocalPhoneOwner(
            number, 'telegram', telegramId, lease.token, lease.serverId
          )
        }
      })

      const pairMsg = `🎉 ${toSmallCaps('PAIRING CODE GENERATED')}

📲 ${toSmallCaps('NUMBER:')} ${number}

<code>${escapeHtml(code)}</code>

${toSmallCaps('TAP AND HOLD THE CODE TO COPY')}

${toSmallCaps('OPEN WHATSAPP > LINKED DEVICES > LINK WITH PHONE NUMBER, AND ENTER THIS CODE.')}

${toSmallCaps('⚡ CODE EXPIRES IN 60 seconds')}`

      const copyToken = randomBytes(18).toString('base64url')

      copyTokens.set(copyToken, {
        code,
        telegramId,
        expiresAt: Date.now() + 60000
      })

      const copyTimer = setTimeout(() => {
        copyTokens.delete(copyToken)
      }, 60000)

      copyTimer.unref?.()

      const keyboard = Markup.inlineKeyboard([
        [
          Markup.button.callback(
            `📋 ${toSmallCaps('copy code')}`,
            `copy_${copyToken}`
          )
        ]
      ])

      await ctx.reply(pairMsg, {
        parse_mode: 'HTML',
        ...keyboard,
        ...doReply(ctx)
      })

      watchPendingPair(number, telegramId)

    } catch (error) {
      finishPendingPair(number)

      console.error(
        '[Telegram] Central pairing request failed:',
        error.message
      )

      if (error.message === 'PHONE_OWNED_BY_ANOTHER_USER') {
        await ctx.reply(
          toSmallCaps(
            '❌ THIS NUMBER IS ALREADY OWNED BY ANOTHER ACCOUNT.'
          ),
          doReply(ctx)
        )
      } else {
        await ctx.reply(
          '❌️ ғᴀɪʟᴇᴅ ᴛᴏ ɢᴇɴᴇʀᴀᴛᴇ ᴛʜᴇ ᴘᴀɪʀɪɴɢ ᴄᴏᴅᴇ.ᴛʀʏ ᴀɢᴀɪɴ ʟᴀᴛᴇʀ',
          doReply(ctx)
        )
      }

    } finally {
      if (statusMsg?.message_id) {
        try {
          await ctx.telegram.deleteMessage(
            ctx.chat.id,
            statusMsg.message_id
          )
        } catch {}
      }
    }
  })

  bot.action(/^copy_([A-Za-z0-9_-]+)$/, async ctx => {
    const token = ctx.match[1]
    const saved = copyTokens.get(token)

    if (!saved || saved.expiresAt <= Date.now()) {
      copyTokens.delete(token)
      return ctx.answerCbQuery(
        'THIS COPY BUTTON HAS EXPIRED. REQUEST A NEW PAIRING CODE.',
        { show_alert: true }
      )
    }

    if (String(ctx.from?.id) !== saved.telegramId) {
      return ctx.answerCbQuery(
        'THIS COPY BUTTON BELONGS TO ANOTHER USER.',
        { show_alert: true }
      )
    }

    // Single-use token.
    copyTokens.delete(token)

    return ctx.answerCbQuery(
      `📋 ${saved.code} - ${toSmallCaps('LONG PRESS THE CODE TO COPY')}`,
      { show_alert: true }
    )
  })
}
