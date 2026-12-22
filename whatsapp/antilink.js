
import fs from 'fs'

// src/whatsapp/antilink.js - Antilink logic separated from index.js

const delay = (ms) => new Promise(r => setTimeout(r, ms))


function getMessageText(msg, body = '') {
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

    add(content.conversation)
    add(content.extendedTextMessage?.text)
    add(content.imageMessage?.caption)
    add(content.videoMessage?.caption)
    add(content.documentMessage?.caption)

    add(
      content.documentWithCaptionMessage
        ?.message?.documentMessage?.caption
    )

    add(content.buttonsResponseMessage?.selectedDisplayText)
    add(content.templateButtonReplyMessage?.selectedDisplayText)
    add(content.listResponseMessage?.title)
    add(content.listResponseMessage?.description)

    walk(content.message, depth + 1)
    walk(content.ephemeralMessage?.message, depth + 1)
    walk(content.viewOnceMessage?.message, depth + 1)
    walk(content.viewOnceMessageV2?.message, depth + 1)
    walk(content.viewOnceMessageV2Extension?.message, depth + 1)
    walk(content.documentWithCaptionMessage?.message, depth + 1)
    walk(content.editedMessage?.message, depth + 1)
  }

  walk(msg?.message)
  add(body)

  return values.join('\n')
}

function containsLink(text = '') {
  const value = String(text)

  const urlPattern =
    /(?:https?:\/\/|ftp:\/\/|www\.)[^\s<>{}\[\]"']+/i

  const domainPattern =
    /(?:^|[^@a-z0-9_-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?::\d{1,5})?(?:\/[^\s<>{}\[\]"']*)?/i

  return urlPattern.test(value) || domainPattern.test(value)
}

function normalizeJid(jid = '') {
  return String(jid || '').trim().toLowerCase().split(':')[0]
}

function identityKeys(value) {
  const jid = normalizeJid(value)
  if (!jid) return []

  const keys = [`jid:${jid}`]

  if (
    jid.endsWith('@s.whatsapp.net') ||
    jid.endsWith('@c.us')
  ) {
    const number = jid.split('@')[0].replace(/\D/g, '')
    if (number) keys.push(`phone:${number}`)
  } else if (!jid.includes('@')) {
    const number = jid.replace(/\D/g, '')
    if (number) keys.push(`phone:${number}`)
  }

  return keys
}

function findParticipant(participants, identities = []) {
  const wanted = new Set(
    identities.flatMap(identityKeys)
  )

  if (!wanted.size) return null

  return participants.find(participant => {
    const fields = [
      participant.id,
      participant.jid,
      participant.lid,
      participant.phoneNumber,
      participant.idAlt,
      participant.phoneNumberAlt,
      participant.participantAlt
    ]

    return fields.some(value =>
      identityKeys(value).some(key => wanted.has(key))
    )
  }) || null
}

function isAdmin(participants, identities, owner) {
  const participant = findParticipant(participants, identities)

  const ownerKeys = new Set(identityKeys(owner))
  const senderKeys = identities.flatMap(identityKeys)

  const isOwner = senderKeys.some(key => ownerKeys.has(key))

  return Boolean(
    isOwner ||
    participant?.admin === 'admin' ||
    participant?.admin === 'superadmin'
  )
}

async function removeMember(sock, chat, target) {
  try {
    const result = await sock.groupParticipantsUpdate(
      chat,
      [target],
      'remove'
    )

    const entries = Array.isArray(result)
      ? result
      : result ? [result] : []

    const success = entries.length > 0 &&
      entries.every(entry => {
        const status = String(entry?.status || '').toLowerCase()
        return status === '200' || status === 'success'
      })

    if (!success) {
      console.error(
        '[ANTILINK] WhatsApp did not confirm removal:',
        JSON.stringify(result)
      )
    }

    return success
  } catch (error) {
    console.error(
      '[ANTILINK] Kick failed:',
      error?.message || error
    )
    return false
  }
}

async function deleteLinkMessage(sock, remoteJid, msg) {
  if (!msg?.key) {
    console.error('[ANTILINK] Cannot delete: message key is missing')
    return false
  }

  try {
    await sock.sendMessage(remoteJid, { delete: msg.key })
    return true
  } catch (error) {
    console.error('[ANTILINK] Message deletion failed:', error?.message || error)
    return false
  }
}

export async function handleAntilink(sock, remoteJid, sender, body, botIdNum, msg) {
  try {
    const alFile = `./database/antilink_${botIdNum}.json`

    if (!remoteJid?.endsWith('@g.us')) return false
    if (!fs.existsSync(alFile)) return false

    let alDb

    try {
      alDb = JSON.parse(fs.readFileSync(alFile, 'utf8'))
    } catch (error) {
      console.error('[ANTILINK] Config read failed:', error.message)
      return false
    }

    const cfg = alDb[remoteJid]
    if (!cfg?.enabled) return false

    const senderNum = String(sender || '').split('@')[0].split(':')[0]
    const messageText = getMessageText(msg, body)

    if (!containsLink(messageText)) return false

    const botJid = sock.user?.id
    if (!botJid) return false

    if (normalizeJid(sender) === normalizeJid(botJid)) return false
    if (senderNum === String(botIdNum).replace(/\D/g, '')) return false

    const metaChk = await sock.groupMetadata(remoteJid).catch(error => {
      console.error('[ANTILINK] Group metadata failed:', error.message)
      return null
    })

    if (!metaChk?.participants) return false

    const senderIdentities = [
      sender,
      msg?.key?.participant,
      msg?.key?.participantAlt,
      msg?.participant
    ]

    const botIdentities = [
      botJid,
      sock.user?.lid,
      sock.user?.phoneNumber,
      sock.user?.idAlt
    ]

    const isSenderAdmin = isAdmin(
      metaChk.participants,
      senderIdentities,
      metaChk.owner
    )

    const isBotAdmin = isAdmin(
      metaChk.participants,
      botIdentities,
      null
    )

    // Never moderate group admins or the group owner.
    if (isSenderAdmin || !isBotAdmin) return false

    const senderParticipant = findParticipant(
      metaChk.participants,
      senderIdentities
    )

    // Use WhatsApp's actual participant JID for removal.
    const targetJid =
      senderParticipant?.id ||
      senderParticipant?.jid ||
      sender

    const mode = cfg.mode || 'warn'

    if (mode === 'delete') {
      await deleteLinkMessage(sock, remoteJid, msg)

      await sock.sendMessage(remoteJid, {
        text: `@${senderNum} ʟɪɴᴋs ᴀʀᴇ ɴᴏᴛᴇ ᴀʟʟᴏᴡᴇᴅ ʜᴇʀᴇ.\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x`,
        mentions: [sender]
      }).catch(() => {})

      return true
    }

    if (mode === 'kick') {
      await deleteLinkMessage(sock, remoteJid, msg)

      const removed = await removeMember(
        sock,
        remoteJid,
        targetJid
      )

      await sock.sendMessage(remoteJid, {
        text: removed
          ? `ʟɪɴᴋ ᴅᴇᴛᴇᴄᴛᴇᴅ\n\n@${senderNum} ᴡᴀs ʀᴇᴍᴏᴠᴇᴅ ғʀᴏᴍ ${metaChk.subject}.\nᴋɪᴄᴋ sᴛᴀᴛᴜs: sᴜᴄᴄᴇss.\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x`
          : `⚠️ @${senderNum}: ᴛʜᴇ ʟɪɴᴋ ᴡᴀs ᴅᴇᴛᴇᴄᴛᴇᴅ, ʙᴜᴛ ᴡʜᴀᴛsᴀᴘᴘ ᴅɪᴅ ɴᴏᴛ ᴄᴏɴғɪʀᴍ ʀᴇᴍᴏᴠᴀʟ.\nᴄʜᴇᴄᴋ ʙᴏᴛ ᴀᴅᴍɪɴ ᴘᴇʀᴍɪssɪᴏɴs.\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x`,
        mentions: [targetJid]
      }).catch(() => {})

      return true
    }

    if (mode === 'mute') {
      await deleteLinkMessage(sock, remoteJid, msg)

      await sock.groupSettingUpdate(remoteJid, 'announcement')
        .catch(error => console.error('[ANTILINK] Group mute failed:', error.message))

      await sock.sendMessage(remoteJid, {
        text: `ʟɪɴᴋ ᴅᴇʟᴇᴛᴇᴅ\n\nɢʀᴏᴜᴘ ᴡɪʟʟ ʙᴇ ᴜɴᴍᴜᴛᴇᴅ ᴀғᴛᴇʀ 1 ᴍɪɴᴜᴛᴇ.\n@${senderNum} sᴛᴏᴘ sᴇɴᴅɪɴɢ ʟɪɴᴋs.\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x`,
        mentions: [sender]
      })

      if (typeof global.saveAutoMuteSchedule === 'function') {
        global.saveAutoMuteSchedule(botIdNum, remoteJid, 'unmute', 60000)
      }

      if (typeof global.scheduleAutoAction === 'function') {
        global.scheduleAutoAction(sock, botIdNum, remoteJid, 'unmute', Date.now() + 60000)
      } else {
        console.error('[ANTILINK] Auto-unmute scheduler is unavailable')
      }

      return true
    }

    if (mode === 'warn') {
      const wlFile = `./database/warnlimit_${botIdNum}.json`
      const warnsFile = `./database/warns_${botIdNum}.json`

      let limit = 3

      if (fs.existsSync(wlFile)) {
        try {
          const limits = JSON.parse(fs.readFileSync(wlFile, 'utf8'))
          const configured = Number(limits[remoteJid]?.limit)

          if (Number.isInteger(configured) && configured > 0) {
            limit = configured
          }
        } catch {}
      }

      // Start the WhatsApp deletion request before local warning bookkeeping.
      const deletion = deleteLinkMessage(sock, remoteJid, msg)

      let warnsDb = {}

      if (fs.existsSync(warnsFile)) {
        try {
          warnsDb = JSON.parse(fs.readFileSync(warnsFile, 'utf8'))
        } catch {}
      }

      if (!warnsDb[remoteJid]) warnsDb[remoteJid] = {}

      const warningKey = targetJid
      const oldCount = Number(
        warnsDb[remoteJid][warningKey]?.count || 0
      )

      // Keep the count at the limit until removal succeeds.
      const count = Math.min(oldCount + 1, limit)

      warnsDb[remoteJid][warningKey] = { count }

      fs.mkdirSync('./database', { recursive: true })
      fs.writeFileSync(warnsFile, JSON.stringify(warnsDb, null, 2))

      await deletion

      if (count < limit) {
        const warnTxt = count === 1
          ? `⚠️ @${senderNum}, links are not allowed in this group. Please follow the group rules. Warning ${count}/${limit}.\n\n> STORM CYBER MD`
          : `🚫 @${senderNum}, this is warning ${count}/${limit}. Links are prohibited in this group. Please stop sharing them.\n\n> STORM CYBER MD`

        await sock.sendMessage(remoteJid, {
          text: warnTxt,
          mentions: [targetJid]
        })

        return true
      }

      await sock.sendMessage(remoteJid, {
        text:
          `⛔ @${senderNum} has reached the warning limit (${count}/${limit}).\n` +
          `The bot is attempting to remove this member.\n\n> STORM CYBER MD`,
        mentions: [targetJid]
      }).catch(() => {})

      const removed = await removeMember(
        sock,
        remoteJid,
        targetJid
      )

      if (removed) {
        delete warnsDb[remoteJid][warningKey]

        if (Object.keys(warnsDb[remoteJid]).length === 0) {
          delete warnsDb[remoteJid]
        }

        fs.writeFileSync(warnsFile, JSON.stringify(warnsDb, null, 2))

        await sock.sendMessage(remoteJid, {
          text:
            `✅ @${senderNum} was removed after reaching the warning limit (${count}/${limit}).\n` +
            `> STORM CYBER MD`,
          mentions: [targetJid]
        }).catch(() => {})
      } else {
        // Keep the final warning saved. A later link can retry removal.
        console.error(
          `[ANTILINK] Removal not confirmed for ${targetJid}; warning count remains ${limit}/${limit}.`
        )

        await sock.sendMessage(remoteJid, {
          text:
            `⚠️ The bot could not remove @${senderNum}.\n` +
            `The warning limit remains ${count}/${limit}. Check the bot's group admin permissions.\n` +
            `> STORM CYBER MD`,
          mentions: [targetJid]
        }).catch(() => {})
      }

      return true
    }

    return false
  } catch (e) {
    console.log('antilink error', e.message)
    return false
  }
}

