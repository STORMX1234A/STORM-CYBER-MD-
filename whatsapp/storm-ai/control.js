import {
  getStormAIState,
  setStormAIOffline,
  setStormAIOnline
} from './state.js'

function cleanText(value) {
  return String(value ?? '').trim()
}

function isOfflineRequest(body) {
  return /^storm(?:\s+ai)?[\s,]+go\s+offline[.!?]*$/i.test(body)
}

function isNaturalWakeRequest(body) {
  return /^storm\s+ai\s+online[.!?]*$/i.test(body)
}

function isPrefixWakeRequest(body, prefix) {
  const command = `${prefix}storm back online`

  return body.toLowerCase() === command.toLowerCase()
}

function isOwner(ctx) {
  return Boolean(
    ctx?.isOwner === true ||
    ctx?.isSubBotOwner === true
  )
}

export async function handleStormAIControl(ctx) {
  const botId = ctx?.botIdNum
  const body = cleanText(ctx?.body)
  const prefix = String(ctx?.prefix ?? '')

  if (!botId) {
    return { handled: false, online: false }
  }

  const state = getStormAIState(botId)

  // Offline mode: only the connected bot owner may wake STORM AI.
  if (!state.isOnline) {
    const wakeRequested =
      isNaturalWakeRequest(body) ||
      isPrefixWakeRequest(body, prefix)

    if (!wakeRequested) {
      return { handled: false, online: false }
    }

    if (!isOwner(ctx)) {
      return { handled: true, online: false, reason: 'owner-only' }
    }

    const result = setStormAIOnline(botId, ctx)

    if (!result.ok) {
      return { handled: true, online: false, reason: result.reason }
    }

    await ctx.reply('STORM AI IS BACK ONLINE.')

    return { handled: true, online: true, action: 'online' }
  }

  // Online mode: process the offline request only.
  if (!isOfflineRequest(body)) {
    return { handled: false, online: true }
  }

  if (!isOwner(ctx)) {
    return { handled: true, online: true, reason: 'owner-only' }
  }

  const result = setStormAIOffline(botId, ctx)

  if (!result.ok) {
    return { handled: true, online: true, reason: result.reason }
  }

  const confirmation =
    `I AM GOING OFFLINE, TO BRING ME BACK ONLINE USE ${prefix}storm back online\n` +
    'OR STORM AI ONLINE'

  await ctx.reply(confirmation)

  return { handled: true, online: false, action: 'offline' }
}
