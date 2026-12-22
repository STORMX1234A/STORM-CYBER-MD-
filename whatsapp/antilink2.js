import fs from 'node:fs'

const DATABASE = './database'
const BURST_LIMIT = 9
const BURST_WINDOW_MS = 700

// Collects messages briefly so a rapid burst can be cleaned
// before the bot attempts to remove the sender.
const pendingBatches = new Map()

function digits(value = '') {
  return String(value)
    .split('@')[0]
    .split(':')[0]
    .replace(/\D/g, '')
}

function sameJid(a, b) {
  return digits(a) !== '' && digits(a) === digits(b)
}

function configFile(botId) {
  return `${DATABASE}/antilink2_${digits(botId)}.json`
}

function warningsFile(botId) {
  return `${DATABASE}/antilink2_warns_${digits(botId)}.json`
}

function readJson(file) {
  try {
    if (!fs.existsSync(file)) return {}
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    console.error('[ANTILINK2] Database read failed:', error.message)
    return {}
  }
}

function writeJson(file, data) {
  fs.mkdirSync(DATABASE, { recursive: true })
  fs.writeFileSync(file, JSON.stringify(data, null, 2))
}

function getMessageText(message) {
  const values = []
  const seen = new Set()

  function add(value) {
    if (typeof value === 'string' && value.trim()) {
      values.push(value)
    }
  }

  function walk(content, depth = 0) {
    if (!content || typeof content !== 'object') return
    if (depth > 10 || seen.has(content)) return

    seen.add(content)

    // Only inspect actual message text and captions.
    add(content.conversation)
    add(content.extendedTextMessage?.text)

    add(content.imageMessage?.caption)
    add(content.videoMessage?.caption)
    add(content.documentMessage?.caption)

    add(
      content.documentWithCaptionMessage
        ?.message?.documentMessage?.caption
    )

    // Text from interactive replies.
    add(content.buttonsResponseMessage?.selectedDisplayText)
    add(content.templateButtonReplyMessage?.selectedDisplayText)
    add(content.listResponseMessage?.title)
    add(content.listResponseMessage?.description)

    // Unwrap supported WhatsApp message containers.
    walk(content.message, depth + 1)
    walk(content.ephemeralMessage?.message, depth + 1)
    walk(content.viewOnceMessage?.message, depth + 1)
    walk(content.viewOnceMessageV2?.message, depth + 1)
    walk(content.viewOnceMessageV2Extension?.message, depth + 1)
    walk(content.documentWithCaptionMessage?.message, depth + 1)
    walk(content.editedMessage?.message, depth + 1)
  }

  walk(message)

  return values.join('\n')
}

// Detects URLs, www links, bare domains, social links,
// WhatsApp/Telegram invites, and shortened URLs.
function containsLink(text = '') {
  const value = String(text)

  const urlPattern =
    /(?:https?:\/\/|ftp:\/\/|www\.)[^\s<>{}\[\]"']+/i

  const domainPattern =
    /(?:^|[^@a-z0-9_-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?::\d{1,5})?(?:\/[^\s<>{}\[\]"']*)?/i

  return urlPattern.test(value) || domainPattern.test(value)
}

async function isGroupAdminOrOwner(sock, ctx) {
  // Trust the context check if it already recognises the admin.
  if (ctx.isSenderAdmin) return true

  const identities = [
    ctx.sender,
    ctx.msg?.key?.participant,
    ctx.msg?.key?.participantAlt,
    ctx.msg?.participant,
    ctx.senderNum
  ].map(digits).filter(Boolean)

  const matches = value => {
    const number = digits(value)
    return Boolean(number && identities.includes(number))
  }

  let metadata = null

  // Refresh metadata so recently changed admin roles are recognised.
  try {
    metadata = await sock.groupMetadata(ctx.from)
  } catch {}

  const groupMeta = metadata || ctx.groupMeta
  const participants = groupMeta?.participants || []

  // Exempt the group owner.
  if (matches(groupMeta?.owner)) return true

  // Compare every available phone/LID identity.
  return participants.some(participant => {
    const isAdmin =
      participant.admin === 'admin' ||
      participant.admin === 'superadmin'

    if (!isAdmin) return false

    return [
      participant.id,
      participant.lid,
      participant.phoneNumber,
      participant.idAlt,
      participant.phoneNumberAlt,
      participant.participantAlt
    ].some(matches)
  })
}

async function reactToMessage(sock, msg, emoji = '⚠️') {
  try {
    await sock.sendMessage(msg.key.remoteJid, {
      react: { text: emoji, key: msg.key }
    })
  } catch {}
}

async function deleteMessage(sock, chat, msg) {
  if (!msg?.key?.id) return false

  try {
    await sock.sendMessage(chat, { delete: msg.key })
    return true
  } catch (error) {
    console.error('[ANTILINK2] Delete failed:', error.message)
    return false
  }
}

async function removeMember(sock, chat, sender) {
  try {
    const result = await sock.groupParticipantsUpdate(
      chat,
      [sender],
      'remove'
    )

    if (!Array.isArray(result) || result.length === 0) {
      return false
    }

    return result.every(item =>
      String(item?.status || '') === '200' ||
      String(item?.status || '') === 'success'
    )
  } catch (error) {
    console.error('[ANTILINK2] Kick failed:', error.message)
    return false
  }
}

async function announceKick(sock, chat, sender, reason) {
  try {
    await sock.sendMessage(chat, {
      text:
        `🚫 @${digits(sender)} ᴡᴀs ʀᴇᴍᴏᴠᴇᴅ ғᴏʀ sᴇɴᴅɪɴɢ ᴘʀᴏʜɪʙɪᴛᴇᴅ ʟɪɴᴋs.\n` +
        `ʀᴇᴀsᴏɴ: ${reason}\n\n` +
        `> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x`,
      mentions: [sender]
    })
  } catch {}
}

function getWarningCount(botId, chat, sender) {
  const db = readJson(warningsFile(botId))
  return Number(db[chat]?.[digits(sender)] || 0)
}

function setWarningCount(botId, chat, sender, count) {
  const file = warningsFile(botId)
  const db = readJson(file)

  if (!db[chat]) db[chat] = {}

  if (count > 0) {
    db[chat][digits(sender)] = count
  } else {
    delete db[chat][digits(sender)]
  }

  writeJson(file, db)
}

async function processBatch(sock, key, batch) {
  const { chat, sender, botId } = batch
  const messages = batch.messages

  // For a burst of nine or more links, delete every collected
  // message before attempting the kick.
  if (messages.length >= BURST_LIMIT) {
    let deleted = 0

    for (const item of messages) {
      if (await deleteMessage(sock, chat, item.msg)) {
        deleted++
      }
    }

    if (deleted !== messages.length) {
      console.error(
        `[ANTILINK2] Flood cleanup incomplete: ${deleted}/${messages.length} deleted`
      )
      return
    }

    const kicked = await removeMember(sock, chat, sender)

    if (kicked) {
      setWarningCount(botId, chat, sender, 0)
      await announceKick(
        sock,
        chat,
        sender,
        'ʀᴀᴘɪᴅ ʟɪɴᴋ ғʟᴏᴏᴅɪɴɢ'
      )
    }

    return
  }

  // For normal offences, delete all collected messages first.
  let deleted = 0

  for (const item of messages) {
    if (await deleteMessage(sock, chat, item.msg)) {
      deleted++
    }
  }

  if (deleted === 0) return

  const oldCount = getWarningCount(botId, chat, sender)
  const count = oldCount + deleted

  if (count >= 3) {
    setWarningCount(botId, chat, sender, count)

    const kicked = await removeMember(sock, chat, sender)

    if (kicked) {
      setWarningCount(botId, chat, sender, 0)
      await announceKick(
        sock,
        chat,
        sender,
        'ʀᴇᴀᴄʜɪɴɢ ᴛʜᴇ ᴛʜɪʀᴅ ʟɪɴᴋ ᴏғғᴇɴᴄᴇ'
      )
    }

    return
  }

  setWarningCount(botId, chat, sender, count)

  const warning = count === 1
    ? '⚠️ ғɪʀsᴛ ᴡᴀʀɴɪɴɢ: ʟɪɴᴋs ᴀʀᴇ ɴᴏᴛ ᴀʟʟᴏᴡᴇᴅ ɪɴ ᴛʜɪs ɢʀᴏᴜᴘ.'
    : '🚨 sᴇᴄᴏɴᴅ ᴡᴀʀɴɪɴɢ: ᴏɴᴇ ᴍᴏʀᴇ ʟɪɴᴋ ᴏғғᴇɴᴄᴇ ᴡɪʟʟ ɢᴇᴛ ʏᴏᴜ ʀᴇᴍᴏᴠᴇᴅ.'

  try {
    await sock.sendMessage(chat, {
      text:
        `@${digits(sender)} ${warning}\n` +
        `ᴡᴀʀɴɪɴɢ ${count}/3\n\n` +
        `> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x`,
      mentions: [sender]
    })
  } catch {}
}

export async function handleAntilink2(sock, ctx) {
  try {
    if (!ctx?.isGroup || !ctx.msg?.message) return false

    // Never moderate the ANTILINK2 control command.
    if (
      ctx.isCmd &&
      ['antilink2', 'antilink2status'].includes(ctx.rawCmd)
    ) {
      return false
    }

    const botId = digits(ctx.botIdNum)
    const chat = ctx.from
    const sender = ctx.sender

    if (!botId || !chat || !sender) return false

    const settings = readJson(configFile(botId))
    if (!settings[chat]?.enabled) return false

    const text = getMessageText(ctx.msg.message)
    if (!containsLink(text)) return false

    // Exempt admins and the group owner.
    if (await isGroupAdminOrOwner(sock, ctx)) return false

    // If the bot is not an admin, it cannot delete or kick.
    // React instead of sending repeated warning messages.
    if (!ctx.isBotAdmin) {
      await reactToMessage(sock, ctx.msg)
      return true
    }

    // Do not moderate the connected bot's own messages.
    if (sameJid(sender, sock.user?.id)) return false

    const key = `${botId}:${chat}:${digits(sender)}`

    let batch = pendingBatches.get(key)

    if (!batch) {
      batch = {
        chat,
        sender,
        botId,
        messages: [],
        timer: null,
        waiters: []
      }

      pendingBatches.set(key, batch)
    }

    batch.messages.push({ msg: ctx.msg })

    return await new Promise(resolve => {
      batch.waiters.push(resolve)

      if (batch.timer) clearTimeout(batch.timer)

      batch.timer = setTimeout(async () => {
        pendingBatches.delete(key)

        try {
          await processBatch(sock, key, batch)
        } catch (error) {
          console.error('[ANTILINK2] Batch failed:', error.message)
        } finally {
          for (const finish of batch.waiters) {
            finish(true)
          }
        }
      }, BURST_WINDOW_MS)
    })
  } catch (error) {
    console.error('[ANTILINK2] Handler failed:', error.message)
    return false
  }
}
