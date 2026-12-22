import fs from 'node:fs'
import path from 'node:path'

const DIR = './database'

function toSC(text) {
  const map = {
    a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ғ',
    g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ',
    m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ',
    s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x',
    y:'ʏ', z:'ᴢ'
  }

  return String(text).toLowerCase().split('')
    .map(char => map[char] || char).join('')
}

function normalizeJid(value) {
  if (!value || typeof value !== 'string') return ''

  let jid = value.trim()

  if (!jid.includes('@') && /^\d+$/.test(jid)) {
    jid += '@s.whatsapp.net'
  }

  const at = jid.indexOf('@')
  if (at < 1) return ''

  const user = jid.slice(0, at).split(':')[0]
  const server = jid.slice(at + 1)

  return user && server ? `${user}@${server}` : ''
}

function participantIds(participant) {
  if (!participant) return []

  return [
    participant.id,
    participant.jid,
    participant.phoneNumber,
    participant.phoneNumberJid,
    participant.lid
  ].map(normalizeJid).filter(Boolean)
}

function findParticipant(participants, identities) {
  const wanted = new Set(
    identities.map(normalizeJid).filter(Boolean)
  )

  if (!wanted.size) return null

  return participants.find(participant =>
    participantIds(participant).some(id => wanted.has(id))
  ) || null
}

function isAdmin(participant) {
  return Boolean(
    participant &&
    (
      participant.admin === 'admin' ||
      participant.admin === 'superadmin' ||
      participant.isAdmin === true
    )
  )
}

function load(file) {
  try {
    if (!fs.existsSync(file)) return {}
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return {}
  }
}

function save(file, data) {
  fs.mkdirSync(DIR, { recursive: true })
  fs.writeFileSync(file, JSON.stringify(data, null, 2))
}

export function isGroupStatusMentionNotification(message) {
  return Boolean(
    message &&
    typeof message.groupStatusMentionMessage === 'object' &&
    message.groupStatusMentionMessage !== null
  )
}

export async function handleAntigroupmention(
  sock, remoteJid, sender, body, botIdNum, msg, isGroup
) {
  try {
    if (!sock || !msg?.message || !msg?.key) return false
    if (!isGroup || !remoteJid?.endsWith('@g.us')) return false
    if (msg.key.fromMe) return false

    // Only handle WhatsApp Status mention notification cards.
    if (!isGroupStatusMentionNotification(msg.message)) return false

    if (
      normalizeJid(msg.key.remoteJid) !== normalizeJid(remoteJid)
    ) return false

    const botId = String(botIdNum || '').replace(/\D/g, '')
    if (!/^\d{8,15}$/.test(botId)) return false

    const configFile = path.join(DIR, `antigroupmention_${botId}.json`)
    const config = load(configFile)

    if (config?.[remoteJid]?.enabled !== true) return false

    const senderIdentities = [
      msg.key.participant,
      msg.key.participantAlt,
      sender
    ].filter(Boolean)

    if (!senderIdentities.length) {
      console.warn('[ANTIGROUPMENTION] Sender identity missing')
      return false
    }

    const metadata = await sock.groupMetadata(remoteJid).catch(() => null)

    if (!metadata?.participants) {
      console.warn('[ANTIGROUPMENTION] Group metadata unavailable')
      return false
    }

    const senderParticipant = findParticipant(
      metadata.participants,
      senderIdentities
    )

    if (!senderParticipant) {
      console.warn('[ANTIGROUPMENTION] Sender not found; skipped')
      return false
    }

    // Never punish group administrators.
    if (isAdmin(senderParticipant)) {
      console.log('[ANTIGROUPMENTION] Admin notification preserved')
      return false
    }

    const botIdentities = [
      sock.user?.id,
      sock.user?.lid,
      sock.user?.phoneNumber,
      botId
    ].filter(Boolean)

    const botParticipant = findParticipant(
      metadata.participants,
      botIdentities
    )

    if (!isAdmin(botParticipant)) {
      console.warn('[ANTIGROUPMENTION] Bot is not confirmed as admin')
      return false
    }

    // Delete only the notification card, never the original Status.
    try {
      await sock.sendMessage(remoteJid, { delete: msg.key })
    } catch (error) {
      console.error(
        '[ANTIGROUPMENTION] Notification deletion failed:',
        error.message
      )
      return false
    }

    const senderJid = normalizeJid(
      senderParticipant.id ||
      senderParticipant.jid ||
      sender
    )

    if (!senderJid) return true

    // Reuse the exact warn files and format used by .warn.
    const limitFile = path.join(DIR, `warnlimit_${botId}.json`)
    const warnFile = path.join(DIR, `antigroupmention_warns_${botId}.json`)

    const limitDb = load(limitFile)
    const warnsDb = load(warnFile)

    let limit = Number(limitDb?.[remoteJid]?.limit) || 3

    if (!Number.isInteger(limit) || limit < 1 || limit > 15) {
      limit = 3
    }

    if (!warnsDb[remoteJid]) {
      warnsDb[remoteJid] = {}
    }

    if (!warnsDb[remoteJid][senderJid]) {
      warnsDb[remoteJid][senderJid] = { count: 0 }
    }

    warnsDb[remoteJid][senderJid].count += 1

    const count = warnsDb[remoteJid][senderJid].count

    save(warnFile, warnsDb)

    const senderNum = senderJid.split('@')[0]

    if (count < limit) {
      await sock.sendMessage(remoteJid, {
        text:
          `⚠️ @${senderNum} ${toSC('warned for mentioning a group in status')}\n` +
          `${toSC('warning count')}: ${count}/${limit}\n` +
          `${toSC('reaching the limit will result in removal')}`,
        mentions: [senderJid]
      })

      console.log(
        `[ANTIGROUPMENTION] Warned ${senderJid}: ${count}/${limit}`
      )

      return true
    }

    await sock.sendMessage(remoteJid, {
      text:
        `🚫 @${senderNum} ${toSC('reached the warning limit')}\n` +
        `${toSC('warnings')}: ${count}/${limit}\n` +
        `${toSC('removing member')}`,
      mentions: [senderJid]
    })

    await new Promise(resolve => setTimeout(resolve, 1500))

    try {
      await sock.groupParticipantsUpdate(
        remoteJid,
        [senderJid],
        'remove'
      )

      // Reset this user's warnings only after a successful removal.
      delete warnsDb[remoteJid][senderJid]
      save(warnFile, warnsDb)

      await sock.sendMessage(remoteJid, {
        text: `✅ @${senderNum} ${toSC('has been removed after reaching the warning limit')}`,
        mentions: [senderJid]
      }).catch(() => {})

      console.log(
        `[ANTIGROUPMENTION] Removed ${senderJid} at ${count}/${limit}`
      )
    } catch (error) {
      console.error('[ANTIGROUPMENTION] Kick failed:', error.message)

      await sock.sendMessage(remoteJid, {
        text: `❌ ${toSC('could not remove member. check bot admin permissions')}`
      }).catch(() => {})
    }

    return true
  } catch (error) {
    console.error('[ANTIGROUPMENTION] Error:', error.message)
    return false
  }
}
