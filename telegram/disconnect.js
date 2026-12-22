// ============================================
// STORM CYBER MD - CENTRAL API DISCONNECT
// Telegram never accesses WhatsApp sessions directly.
// ============================================

import { getLocalPhonesByOwner } from '../local-system/store.js'
import { permanentlyDisconnectTelegramPhone } from '../core/permanentDisconnect.js'

function toSmallCaps(text) {
  const map = {
    a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ғ',
    g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ',
    m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ',
    s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x',
    y:'ʏ', z:'ᴢ'
  }

  return String(text || '')
    .toLowerCase()
    .split('')
    .map(c => map[c] || c)
    .join('')
}

function cleanPhone(value) {
  let number = String(value || '').replace(/[^0-9]/g, '')

  if (number.startsWith('0')) {
    number = number.slice(1)
  }

  return number
}

function getTelegramUserId(ctx) {
  const id = ctx.from?.id

  return id === undefined || id === null
    ? ''
    : String(id)
}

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

function confirmKeyboard(number) {
  return {
    reply_markup: {
      inline_keyboard: [[
        {
          text: `✅ ${toSmallCaps('yes, disconnect')}`,
          callback_data: `disc_confirm_${number}`
        },
        {
          text: `❌ ${toSmallCaps('cancel')}`,
          callback_data: `disc_cancel_${number}`
        }
      ]]
    }
  }
}

async function updateMessage(ctx, text, extra = {}) {
  try {
    if (ctx.callbackQuery) {
      return await ctx.editMessageText(text, extra)
    }

    return await ctx.reply(text, extra)
  } catch {
    try {
      return await ctx.reply(text, extra)
    } catch (error) {
      console.log('TELEGRAM DISCONNECT MESSAGE ERROR:', error.message)
    }
  }
}

async function getOwnedPhones(userId) {
  if (!/^[0-9]{1,128}$/.test(userId)) {
    throw new Error('INVALID_TELEGRAM_USER')
  }

  return getLocalPhonesByOwner('telegram', userId)
}

function ownsPhone(phones, number) {
  return phones.some(item => item.phone === number)
}

function confirmationText(number) {
  return (
    `⚠️ ${toSmallCaps('disconnect')} +${number}?\n\n` +
    `${toSmallCaps('this will log out your whatsapp session and delete its saved session folder.')}\n\n` +
    `${toSmallCaps('all saved settings and session data for this number will be permanently deleted.')}\n\n` +
    `${toSmallCaps('you will need to pair again to reconnect.')}`
  )
}

function safeFailureText(error) {
  const code = String(error?.message || '')

  if (code === 'PHONE_OWNED_BY_ANOTHER_USER') {
    return toSmallCaps('this number is not owned by your telegram account.')
  }

  if (code === 'PHONE_NOT_REGISTERED') {
    return toSmallCaps('this number is no longer registered.')
  }

  if (code === 'PHONE_WORKER_NOT_ASSIGNED' ||
      code === 'NO_AVAILABLE_WHATSAPP_WORKER') {
    return toSmallCaps('⚠️ the whatsapp server is currently unavailable. your request was not confirmed.')
  }

  return toSmallCaps('❌️ disconnection could not be confirmed. please check your session list before trying again.')
}

// ======================================
// DISCONNECT COMMAND
// ======================================

export async function disconnectCommand(ctx) {
  const userId = getTelegramUserId(ctx)

  if (!userId) {
    return ctx.reply(
      toSmallCaps('⚠️ unable to identify your telegram account.')
    )
  }

  const raw = ctx.message?.text?.split(/\s+/)[1] || ''
  const number = raw ? cleanPhone(raw) : ''

  if (raw && !/^[0-9]{8,15}$/.test(number)) {
    return ctx.reply(
      `❌ ${toSmallCaps('invalid phone number.')}`,
      doReply(ctx)
    )
  }

  const status = await ctx.reply(
    `⌛ ${toSmallCaps('checking your registered numbers...')}`,
    doReply(ctx)
  )

  const deadlineAt = Date.now() + 25000;

  try {
    const phones = await getOwnedPhones(userId)

    if (number) {
      if (!ownsPhone(phones, number)) {
        return ctx.telegram.editMessageText(
          ctx.chat.id,
          status.message_id,
          undefined,
          `🚫 ${toSmallCaps('this is not your session. you can only disconnect your own number.')}`
        )
      }

      return ctx.telegram.editMessageText(
        ctx.chat.id,
        status.message_id,
        undefined,
        confirmationText(number),
        confirmKeyboard(number)
      )
    }

    if (!phones.length) {
      return ctx.telegram.editMessageText(
        ctx.chat.id,
        status.message_id,
        undefined,
        `🚫 ${toSmallCaps('you have no registered numbers to disconnect.')}\n\n` +
        `${toSmallCaps('pair a whatsapp number first using /pair.')}`
      )
    }

    const rows = []

    for (let i = 0; i < phones.length; i += 2) {
      const row = [{
        text: `+${phones[i].phone}`,
        callback_data: `disc_view_${phones[i].phone}`
      }]

      if (phones[i + 1]) {
        row.push({
          text: `+${phones[i + 1].phone}`,
          callback_data: `disc_view_${phones[i + 1].phone}`
        })
      }

      rows.push(row)
    }

    return ctx.telegram.editMessageText(
      ctx.chat.id,
      status.message_id,
      undefined,
      `✅ ${toSmallCaps('your registered numbers')}\n\n` +
      `${toSmallCaps('select the number you want to disconnect:')}`,
      {
        reply_markup: {
          inline_keyboard: rows
        }
      }
    )
  } catch (error) {
    console.log('TELEGRAM DISCONNECT LIST ERROR:', error.message)

    return ctx.telegram.editMessageText(
      ctx.chat.id,
      status.message_id,
      undefined,
      `❌ ${toSmallCaps('could not load your registered numbers. try again later.')}`
    )
  }
}

// ======================================
// BUTTON ACTIONS
// ======================================

export async function disconnectActions(ctx) {
  const data = ctx.callbackQuery?.data || ''

  if (!data.startsWith('disc_')) return

  const userId = getTelegramUserId(ctx)

  if (!userId) {
    return ctx.answerCbQuery(
      toSmallCaps('unable to identify your telegram account.'),
      { show_alert: true }
    ).catch(() => {})
  }

  const prefix = data.startsWith('disc_view_')
    ? 'disc_view_'
    : data.startsWith('disc_confirm_')
      ? 'disc_confirm_'
      : data.startsWith('disc_cancel_')
        ? 'disc_cancel_'
        : null

  if (!prefix) {
    return ctx.answerCbQuery(toSmallCaps('invalid action.'), {
      show_alert: true
    }).catch(() => {})
  }

  const number = cleanPhone(data.slice(prefix.length))

  if (!/^[0-9]{8,15}$/.test(number)) {
    return ctx.answerCbQuery(toSmallCaps('invalid phone number.'), {
      show_alert: true
    }).catch(() => {})
  }

  await ctx.answerCbQuery().catch(() => {})

  let phones

  const deadlineAt = Date.now() + 25000;

  try {
    phones = await getOwnedPhones(userId)
  } catch (error) {
    console.log('DISCONNECT OWNERSHIP CHECK ERROR:', error.message)

    return updateMessage(
      ctx,
      `❌ ${toSmallCaps('could not verify ownership. no disconnection was requested.')}`
    )
  }

  if (!ownsPhone(phones, number)) {
    return updateMessage(
      ctx,
      `🚫 ${toSmallCaps('this number is not registered to your telegram account.')}`
    )
  }

  if (prefix === 'disc_view_') {
    return updateMessage(
      ctx,
      confirmationText(number),
      confirmKeyboard(number)
    )
  }

  if (prefix === 'disc_cancel_') {
    return updateMessage(
      ctx,
      `🛑 ${toSmallCaps('disconnection cancelled')}\n\n` +
      `✅ ${toSmallCaps('your whatsapp session was not changed.')}`
    )
  }

  if (prefix === 'disc_confirm_') {
    await updateMessage(
      ctx,
      `⌛ ${toSmallCaps('disconnecting your session...')}\n\n` +
      `${toSmallCaps('the server is processing your confirmed request. please wait.')}`
    )

    try {
      const removed = await permanentlyDisconnectTelegramPhone(number, userId)

      if (removed !== true) {
        throw new Error('DISCONNECT_FAILED')
      }

      await updateMessage(
        ctx,
        `✅ ${toSmallCaps('permanent disconnection completed.')}\n\n` +
        `📁 ${toSmallCaps('session and saved settings deleted:')} +${number}\n` +
        `🔒 ${toSmallCaps('local ownership and lease cleared.')}\n\n` +
        `🔄 ${toSmallCaps('use /pair to connect again as a fresh session.')}`
      )

      return ctx.answerCbQuery(
        toSmallCaps('your session was disconnected.'),
        { show_alert: true }
      ).catch(() => {})
    } catch (error) {
      console.log('LOCAL PERMANENT DISCONNECT ERROR:', error.message)

      await updateMessage(
        ctx,
        `❌ ${toSmallCaps('disconnection not confirmed.')}\n\n` +
        `${toSmallCaps(safeFailureText(error))}`
      )

      return ctx.answerCbQuery(
        toSmallCaps('disconnection not confirmed.'),
        { show_alert: true }
      ).catch(() => {})
    }
  }
}

export default disconnectCommand
