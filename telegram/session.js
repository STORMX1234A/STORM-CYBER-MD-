import {
  getLocalPhonesByOwner,
  registerLocalPhoneOwner
} from '../local-system/store.js'

// ======================================
// STORM CYBER MD - CENTRAL SESSION MANAGER
// ======================================

function toSmallCaps(text) {
  const map = {
    a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ',
    f:'ғ', g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ',
    k:'ᴋ', l:'ʟ', m:'ᴍ', n:'ɴ', o:'ᴏ',
    p:'ᴘ', q:'ǫ', r:'ʀ', s:'s', t:'ᴛ',
    u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x', y:'ʏ', z:'ᴢ'
  }

  return String(text ?? '')
    .toLowerCase()
    .split('')
    .map(char => map[char] || char)
    .join('')
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

const wrap = text => `<blockquote>${text}</blockquote>`

function doReply(ctx) {
  if (ctx.message) {
    return {
      reply_parameters: {
        message_id: ctx.message.message_id
      }
    }
  }
  return {}
}

function cleanPhone(number) {
  let value = String(number ?? '').replace(/\D/g, '')
  if (value.startsWith('0')) {
    value = value.slice(1)
  }
  return value
}

function validTelegramUser(ctx) {
  return /^[0-9]{1,128}$/.test(String(ctx.from?.id ?? ''))
}

async function getOwnedPhones(ctx, deadlineAt = Date.now() + 25000) {
  if (!validTelegramUser(ctx)) {
    throw new Error('INVALID_TELEGRAM_USER')
  }
  return getLocalPhonesByOwner('telegram', String(ctx.from.id))
}

async function ownsSession(ctx, number, deadlineAt = Date.now() + 25000) {
  const phones = await getOwnedPhones(ctx, deadlineAt)
  return phones.some(item => item.phone === cleanPhone(number))
}

function getStateLabel(state) {
  const labels = {
    online: 'online',
    offline: 'offline',
    logged_out: 'logged out',
    interrupted: 'interrupted',
    pairing: 'pairing'
  }
  return labels[state] || 'unknown'
}

function isOnlineState(state) {
  return state === 'online'
}

// ======================================
// CHECKING MESSAGE
// Keep it visible until the result arrives.
// ======================================

async function showChecking(ctx) {
  const message = wrap(toSmallCaps('⏳️ checking server(s)...'))

  if (ctx.callbackQuery) {
    try {
      await ctx.editMessageText(message, { parse_mode: 'HTML' })
    } catch {}
    return null
  }

  return ctx.reply(
    message,
    { parse_mode: 'HTML', ...doReply(ctx) }
  ).catch(() => null)
}

// ======================================
// RESPONSE HANDLER
// Edits the checking message instead of
// deleting it and sending another message.
// ======================================

async function sendSessionResponse(
  ctx,
  message,
  options,
  isEdit = false,
  checkingMessage = null
) {
  if (checkingMessage) {
    return ctx.telegram.editMessageText(
      ctx.chat.id,
      checkingMessage.message_id,
      undefined,
      message,
      options
    ).catch(() => null)
  }

  if (isEdit) {
    return ctx.editMessageText(message, options).catch(() => null)
  }

  return ctx.reply(message, {
    ...options,
    ...doReply(ctx)
  })
}

// ======================================
// SESSION LIST
// ======================================

async function sendSessionList(
  ctx,
  isEdit = false,
  deadlineAt = Date.now() + 25000,
  checkingMessage = null
) {
  let phones

  try {
    phones = await getOwnedPhones(ctx, deadlineAt)
  } catch (error) {
    const text = error?.message === 'COMMAND_TIMEOUT'
      ? '❌ request timed out. please try again.'
      : '❌ could not retrieve your sessions. please try again.'

    const message = wrap(toSmallCaps(text))

    return sendSessionResponse(
      ctx,
      message,
      {
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [] }
      },
      isEdit,
      checkingMessage
    )
  }

  if (!phones.length) {
    const message = wrap(
      toSmallCaps('❌ you have no registered sessions yet. use /pair 2567... to connect a number.')
    )

    return sendSessionResponse(
      ctx,
      message,
      {
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [] }
      },
      isEdit,
      checkingMessage
    )
  }

  const livePhones = phones.map(item => {
    let status = 'unknown'
    let online = false

    if (typeof global.getWhatsAppSessionInfo === 'function') {
      try {
        const info = global.getWhatsAppSessionInfo(item.phone)
        if (info && typeof info.connected === 'boolean') {
          online = info.connected
          status = online ? 'online' : 'offline'
        }
      } catch {}
    }

    return { ...item, liveStatus: status, liveOnline: online }
  })

  const lines = livePhones.map(item => {
    const dot = item.liveStatus === 'online'
      ? '🟢'
      : item.liveStatus === 'offline'
        ? '🔴'
        : '⚪'

    return `${dot} +${escapeHtml(item.phone)} — ${toSmallCaps(item.liveStatus)}`
  }).join('\n')

  const message = wrap(
    `⚡ ${toSmallCaps('storm cyber md')}\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `📡 ${toSmallCaps('session monitor')}\n\n` +
    `${lines}\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `👆 ${toSmallCaps('select a number to inspect its live status')}`
  )

  const keyboard = livePhones.map(item => {
    const dot = item.liveStatus === 'online'
      ? '🟢'
      : item.liveStatus === 'offline'
        ? '🔴'
        : '⚪'

    return [{
      text: `📱 +${item.phone} ${dot}`,
      callback_data: `sess_view_${item.phone}`
    }]
  })

  const options = {
    parse_mode: 'HTML',
    reply_markup: { inline_keyboard: keyboard }
  }

  return sendSessionResponse(
    ctx,
    message,
    options,
    isEdit,
    checkingMessage
  )
}

// ======================================
// SESSION DETAILS
// ======================================

async function sendDetail(
  ctx,
  number,
  isEdit = false,
  deadlineAt = Date.now() + 25000,
  checkingMessage = null
) {
  number = cleanPhone(number)

  if (!/^[0-9]{8,15}$/.test(number)) {
    const message = wrap(toSmallCaps('❌ please provide a valid phone number.'))

    return sendSessionResponse(
      ctx,
      message,
      {
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [] }
      },
      isEdit,
      checkingMessage
    )
  }

  try {
    if (!(await ownsSession(ctx, number, deadlineAt))) {
      const message = wrap(
        toSmallCaps('❌ this session does not belong to your telegram account.')
      )

      return sendSessionResponse(
        ctx,
        message,
        {
          parse_mode: 'HTML',
          reply_markup: { inline_keyboard: [] }
        },
        isEdit,
        checkingMessage
      )
    }

    if (typeof global.getWhatsAppSessionInfo !== 'function') {
      throw new Error('WHATSAPP_SESSION_ENGINE_UNAVAILABLE')
    }
    const info = global.getWhatsAppSessionInfo(number)

    const connected = info.connected === true
    const registered = info.registered === true
    const dot = connected ? '🟢' : '🔴'
    const status = String(
      info.status || (connected ? 'online' : 'offline')
    ).slice(0, 40)

    const reason = String(
      info.reason || (connected ? 'connected' : 'not connected')
    ).slice(0, 120)

    let inner = ''

    inner += `⚡ ${toSmallCaps('storm cyber md')}\n`
    inner += `━━━━━━━━━━━━━━━━━━\n`
    inner += `📱 ${toSmallCaps('whatsapp session')}\n\n`
    inner += `▸ ${toSmallCaps('number')}\n`
    inner += `  +${escapeHtml(number)}\n\n`
    inner += `▸ ${toSmallCaps('connection')}\n`
    inner += `  ${dot} ${toSmallCaps(escapeHtml(status))}\n`
    inner += `━━━━━━━━━━━━━━━━━━\n`
    inner += `🧩 ${toSmallCaps('session information')}\n`
    inner += `▸ ${toSmallCaps('registered')}: ${toSmallCaps(registered ? 'yes' : 'no')}\n`
    inner += `▸ ${toSmallCaps('session found')}: ${toSmallCaps(info.exists === true ? 'yes' : 'no')}\n`
    inner += `▸ ${toSmallCaps('engine')}: ${toSmallCaps(escapeHtml(reason))}\n`
    inner += `━━━━━━━━━━━━━━━━━━\n\n`

    let keyboard

    if (connected) {
      inner += `🟢 ${toSmallCaps('this number is linked and connected to whatsapp.')}\n\n`
      inner += toSmallCaps('your bot is online and ready to use.')

      keyboard = [[
        {
          text: `⬅️ ${toSmallCaps('back')}`,
          callback_data: 'sess_back'
        }
      ]]
    } else {
      inner += `🔴 ${toSmallCaps('this number is currently offline.')}\n`
      inner += toSmallCaps('you can request a fresh pairing code to reconnect.')

      keyboard = [
        [{
          text: `🔗 ${toSmallCaps('re-pair now')}`,
          callback_data: `sess_repair_${number}`
        }],
        [
          {
            text: `🔄 ${toSmallCaps('refresh')}`,
            callback_data: `sess_refresh_${number}`
          },
          {
            text: `⬅️ ${toSmallCaps('back')}`,
            callback_data: 'sess_back'
          }
        ]
      ]
    }

    const message = wrap(inner)
    const options = {
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: keyboard }
    }

    return sendSessionResponse(
      ctx,
      message,
      options,
      isEdit,
      checkingMessage
    )

  } catch (error) {
    const text = error?.message === 'COMMAND_TIMEOUT'
      ? '❌ request timed out. please try again.'
      : '❌ could not retrieve live session information. please try again.'

    const message = wrap(toSmallCaps(text))

    return sendSessionResponse(
      ctx,
      message,
      {
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [[
            {
              text: `⬅️ ${toSmallCaps('back')}`,
              callback_data: 'sess_back'
            }
          ]]
        }
      },
      isEdit,
      checkingMessage
    )
  }
}

// ======================================
// /SESSION COMMAND
// ======================================

export async function sessionCommand(ctx) {
  const arg = ctx.message?.text?.split(/\s+/)[1] || ''
  const number = cleanPhone(arg)

  const checkingMessage = await showChecking(ctx)
  const deadlineAt = Date.now() + 25000

  if (number) {
    return sendDetail(
      ctx,
      number,
      false,
      deadlineAt,
      checkingMessage
    )
  }

  return sendSessionList(
    ctx,
    false,
    deadlineAt,
    checkingMessage
  )
}

// ======================================
// RE-PAIR THROUGH CENTRAL API
// ======================================

async function repairSession(
  ctx,
  number,
  deadlineAt = Date.now() + 25000
) {
  number = cleanPhone(number)

  if (!/^[0-9]{8,15}$/.test(number)) return

  try {
    if (!(await ownsSession(ctx, number, deadlineAt))) {
      return ctx.reply(
        wrap(toSmallCaps('❌ you do not own this session.')),
        { parse_mode: 'HTML' }
      )
    }

    await ctx.reply(
      wrap(toSmallCaps(`🔄 requesting a new pairing code for +${number}...`)),
      { parse_mode: 'HTML' }
    )

    if (typeof global.requestPairFromEngine !== 'function') {
      throw new Error('WHATSAPP_PAIR_ENGINE_UNAVAILABLE')
    }

    const telegramId = String(ctx.from.id);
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

    const message = wrap(
      `✅ ${toSmallCaps('pairing code generated')}\n\n📲 ${toSmallCaps('number:')} +${number}\n\n<code>${escapeHtml(code)}</code>\n\n${toSmallCaps('open whatsapp > linked devices > link with phone number, and enter this code.')}\n\n${toSmallCaps('code expires in 60 seconds')}`
    )

    return ctx.reply(message, { parse_mode: 'HTML' })

  } catch {
    return ctx.reply(
      wrap(toSmallCaps('❌ failed to generate the pairing code')),
      { parse_mode: 'HTML' }
    )
  }
}

// ======================================
// SESSION BUTTON ACTIONS
// ======================================

export async function sessionActions(ctx) {
  const data = ctx.callbackQuery?.data || ''

  if (!data.startsWith('sess_')) return

  try {
    await ctx.answerCbQuery()
  } catch {}

  if (data === 'sess_back') {
    await showChecking(ctx)

    const deadlineAt = Date.now() + 25000

    return sendSessionList(ctx, true, deadlineAt)
  }

  if (
    data.startsWith('sess_view_') ||
    data.startsWith('sess_refresh_')
  ) {
    const prefix = data.startsWith('sess_view_')
      ? 'sess_view_'
      : 'sess_refresh_'

    const number = cleanPhone(data.slice(prefix.length))

    await showChecking(ctx)

    const deadlineAt = Date.now() + 25000

    return sendDetail(ctx, number, true, deadlineAt)
  }

  if (data.startsWith('sess_repair_')) {
    const number = cleanPhone(data.slice('sess_repair_'.length))
    return repairSession(ctx, number)
  }
}
