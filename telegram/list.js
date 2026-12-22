import { getLocalPhoneSummary } from '../local-system/store.js'

function toSmallCaps(str) {
  const map = {
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ꜰ',g:'ɢ',h:'ʜ',i:'ɪ',
    j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',
    s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'
  }
  return String(str).split('').map(c => map[c.toLowerCase()] || c).join('')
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

function buildMessage(paired, connected, disconnected, reachable) {
  const total = paired

  const status = reachable
    ? toSmallCaps('server status: connected')
    : toSmallCaps('server status: unreachable')

  return `⌛️ ${toSmallCaps('session count')}

➤ ${toSmallCaps('paired:')} ${paired}
➤ ${toSmallCaps('connected:')} ${connected}
➤ ${toSmallCaps('shared:')} —

➤ ${toSmallCaps('disconnected:')} ${disconnected}

➤ ${toSmallCaps('total:')} ${total}

↳ ${status}`
}

export async function listCommand(ctx, isEdit = false) {
  const statusMsg = await ctx.reply(
    `🔄 ${toSmallCaps('scanning network servers...')}`,
    doReply(ctx)
  )

  await new Promise(r => setTimeout(r, 3000))

  let message
  try {
    const summary = await getLocalPhoneSummary()
    message = buildMessage(
      summary.total,
      summary.connected,
      summary.disconnected,
      summary.serverReachable
    )
  } catch {
    message = buildMessage(0, 0, 0, false)
  }

  return ctx.telegram.editMessageText(
    ctx.chat.id,
    statusMsg.message_id,
    undefined,
    message
  )
}

export async function listActions(ctx) {
  try {
    await ctx.answerCbQuery()
  } catch {}

  await ctx.editMessageText(
    `🔄 ${toSmallCaps('scanning network servers...')}`
  )

  await new Promise(r => setTimeout(r, 3000))

  let message
  try {
    const summary = await getLocalPhoneSummary()
    message = buildMessage(
      summary.total,
      summary.connected,
      summary.disconnected,
      summary.serverReachable
    )
  } catch {
    message = buildMessage(0, 0, 0, false)
  }

  return ctx.editMessageText(message)
}

export default listCommand
