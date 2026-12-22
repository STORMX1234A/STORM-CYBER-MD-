
import fs from 'fs'
import { proto, generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { stormStyle } from '../core/stormStyle.js'

const pendingSelections = new Map()
const socketData = new WeakMap()

function toSC(value) {
  const mp = {
    a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ғ',
    g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ',
    m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ',
    s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x',
    y:'ʏ', z:'ᴢ'
  }

  return String(value).toLowerCase()
    .split('')
    .map(char => mp[char] || char)
    .join('')
}

function digits(value) {
  return String(value || '')
    .split(':')[0]
    .replace(/\D/g, '')
}

function normalizeJid(value) {
  return String(value || '').split(':')[0].toLowerCase()
}

function addIdentity(set, value) {
  if (!value) return

  const jid = normalizeJid(value)

  if (jid.includes('@')) set.add(jid)

  const number = digits(jid)
  if (number) set.add(number)
}

function matchesIdentity(set, value) {
  if (!value) return false

  const jid = normalizeJid(value)
  const number = digits(jid)

  return set.has(jid) || (number && set.has(number))
}

function getBotId(sock) {
  return digits(sock.user?.id)
}

function getConfigFile(botId) {
  return `./database/autoview_${botId}.json`
}

function readConfig(botId) {
  try {
    const file = getConfigFile(botId)

    if (!fs.existsSync(file)) return null

    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    console.error('[AUTOVIEW] Config read failed:', error.message)
    return null
  }
}

function getButtonId(msg) {
  let message = msg.message || {}

  while (
    message.ephemeralMessage?.message ||
    message.viewOnceMessage?.message ||
    message.viewOnceMessageV2?.message
  ) {
    message =
      message.ephemeralMessage?.message ||
      message.viewOnceMessage?.message ||
      message.viewOnceMessageV2?.message
  }

  const nativeResponse =
    message.interactiveResponseMessage?.nativeFlowResponseMessage

  if (nativeResponse?.paramsJson) {
    try {
      const params = JSON.parse(nativeResponse.paramsJson)
      return params.id || params.selected_id || ''
    } catch (error) {
      console.error('[AUTOVIEW] Invalid button response:', error.message)
    }
  }

  return (
    message.buttonsResponseMessage?.selectedButtonId ||
    message.templateButtonReplyMessage?.selectedId ||
    ''
  )
}
function getPendingKey(botId, chat, sender) {
  return `${botId}:${chat}:${sender}`
}

// Each socket has its own contact and group data.
export function initializeAutoView(sock) {
  if (socketData.has(sock)) return socketData.get(sock)

  const data = {
    contacts: new Set(),
    groups: new Set(),
    groupsLoadedAt: 0,
    viewed: new Set()
  }

  socketData.set(sock, data)

  // Contacts explicitly supplied by Baileys contact sync.
  sock.ev.on('contacts.upsert', contacts => {
    for (const contact of contacts || []) {
      addIdentity(data.contacts, contact.id)
      addIdentity(data.contacts, contact.phoneNumber)
      addIdentity(data.contacts, contact.lid)
    }
  })

  // Update names/details only for identities already synced.
  sock.ev.on('contacts.update', contacts => {
    for (const contact of contacts || []) {
      const jid = normalizeJid(contact.id)
      if (jid && data.contacts.has(jid)) {
        addIdentity(data.contacts, contact.id)
      }
    }
  })

  // Refresh group membership after participant changes.
  sock.ev.on('group-participants.update', () => {
    data.groupsLoadedAt = 0
  })

  return data
}

async function refreshGroups(sock, data) {
  const now = Date.now()

  // Cache group membership for two minutes.
  if (data.groupsLoadedAt && now - data.groupsLoadedAt < 120000) {
    return
  }

  if (typeof sock.groupFetchAllParticipating !== 'function') {
    throw new Error('Group fetching is unavailable')
  }

  const groups = await sock.groupFetchAllParticipating()
  const members = new Set()

  for (const group of Object.values(groups || {})) {
    for (const participant of group.participants || []) {
      addIdentity(members, participant.id)
    }
  }

  data.groups = members
  data.groupsLoadedAt = now
}

async function sendAutoViewButtons(sock, chat, text, buttons, quoted) {
  const generated = generateWAMessageFromContent(
    chat,
    {
      viewOnceMessage: {
        message: {
          messageContextInfo: {
            deviceListMetadata: {},
            deviceListMetadataVersion: 2
          },
          interactiveMessage: proto.Message.InteractiveMessage.create({
            body: proto.Message.InteractiveMessage.Body.create({
              text: stormStyle(text)
            }),
            nativeFlowMessage:
              proto.Message.InteractiveMessage.NativeFlowMessage.create({
                buttons: buttons.map(button => ({
                  name: 'quick_reply',
                  buttonParamsJson: JSON.stringify({
                    display_text: button.label,
                    id: button.id
                  })
                })),
                messageVersion: 3
              })
          })
        }
      }
    },
    {
      userJid: sock.user?.id,
      quoted
    }
  )

  await sock.relayMessage(chat, generated.message, {
    messageId: generated.key.id
  })

  return generated
}

export async function sendAutoViewMenu(sock, chat, quoted) {
  return sendAutoViewButtons(
    sock,
    chat,
    `👁️ *${toSC('autoview')}*\n\n${toSC('select to continue')}\n\n> ${toSC('powered by storm x')}`,
    [
      {
        id: 'storm_autoview:open',
        label: 'SELECT'
      }
    ],
    quoted
  )
}

export async function handleAutoViewButton(sock, msg, isSubBotSession) {
  const buttonId = getButtonId(msg)

  if (!buttonId.startsWith('storm_autoview:')) return false

  const chat = msg.key?.remoteJid
  const botId = getBotId(sock)

  if (!chat || !botId) return true

  // Only the linked subbot account may use these buttons.
  if (!isSubBotSession || !msg.key?.fromMe) {
    await sock.sendMessage(chat, {
      text: `🔒 ${toSC('only the linked subbot account can use this menu')}`
    }, { quoted: msg })

    return true
  }

  const sender = botId
  const key = getPendingKey(botId, chat, sender)

  if (buttonId === 'storm_autoview:open') {
    await sendAutoViewButtons(
      sock,
      chat,
      `👁️ *${toSC('select status source')}*\n\n${toSC('choose one option below')}\n\n> ${toSC('powered by storm x')}`,
      [
        { id: 'storm_autoview:groups', label: 'GROUPS' },
        { id: 'storm_autoview:contacts', label: 'CONTACTS' },
        { id: 'storm_autoview:any', label: 'ANY' }
      ],
      msg
    )

    return true
  }

  const modes = {
    'storm_autoview:groups': 'groups',
    'storm_autoview:contacts': 'contacts',
    'storm_autoview:any': 'any'
  }

  if (modes[buttonId]) {
    pendingSelections.set(key, modes[buttonId])

    await sendAutoViewButtons(
      sock,
      chat,
      `✅ *${toSC('selection ready')}*\n\n${toSC(modes[buttonId])}\n\n${toSC('press process to save')}\n\n> ${toSC('powered by storm x')}`,
      [
        {
          id: 'storm_autoview:process',
          label: 'PROCESS'
        }
      ],
      msg
    )

    return true
  }

  if (buttonId === 'storm_autoview:process') {
    const mode = pendingSelections.get(key)

    if (!mode) {
      await sock.sendMessage(chat, {
        text: toSC('selection expired. send .autoview again')
      }, { quoted: msg })

      return true
    }

    fs.mkdirSync('./database', { recursive: true })

    fs.writeFileSync(
      getConfigFile(botId),
      JSON.stringify({
        enabled: true,
        mode
      }, null, 2)
    )

    pendingSelections.delete(key)

    await sock.sendMessage(chat, {
      text: `👁️ *${toSC('autoview activated')}* ✅\n\n${toSC('mode')}: ${toSC(mode)}\n\n> ${toSC('powered by storm x')}`
    }, { quoted: msg })

    return true
  }

  return true
}

// Called for incoming status messages.
export async function handleAutoViewStatus(
  sock,
  msg,
  isSubBotSession,
  eventType
) {
  try {
    if (!isSubBotSession) return false

    if (eventType !== 'notify') return false

    if (msg.key?.remoteJid !== 'status@broadcast') return false

    if (msg.key?.fromMe) return false

    const botId = getBotId(sock)
    if (!botId) return false

    const config = readConfig(botId)

    if (!config?.enabled) return false

    const author =
      msg.key?.participant ||
      msg.participant ||
      msg.key?.remoteJid

    if (!author) return false

    const data = initializeAutoView(sock)

    let allowed = false

    if (config.mode === 'any') {
      allowed = true
    }

    if (config.mode === 'groups') {
      await refreshGroups(sock, data)
      allowed = matchesIdentity(data.groups, author)
    }

    if (config.mode === 'contacts') {
      allowed = matchesIdentity(data.contacts, author)
    }

    if (!allowed) return false

    const messageId = msg.key?.id

    if (!messageId) return false

    if (data.viewed.has(messageId)) return true

    await sock.readMessages([msg.key])

    data.viewed.add(messageId)

    // Keep the duplicate-protection cache bounded.
    if (data.viewed.size > 500) {
      const oldest = data.viewed.values().next().value
      data.viewed.delete(oldest)
    }

    return true
  } catch (error) {
    console.error('[AUTOVIEW STATUS]', error.message)
    return false
  }
}

