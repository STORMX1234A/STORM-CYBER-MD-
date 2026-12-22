import fs from 'fs'
import { clearConfigCache } from './context.js'

export function getBotId(sock) {
  return String(sock.user?.id || '')
    .split(':')[0]
    .split('@')[0]
    .replace(/[^0-9]/g, '')
}

export function getSudoFile(botId) {
  return `./database/sudo_${botId}.json`
}

export function normalizeNumber(value) {
  return String(value || '').replace(/[^0-9]/g, '')
}

export function isBotOwner(sock, m) {
  const botId = getBotId(sock)
  const sender = normalizeNumber(m.sender)

  return Boolean(
    m.key?.fromMe ||
    (botId && sender === botId)
  )
}

export function getAllSudo(botId) {
  const files = [
    getSudoFile(botId),
    './database/sudo.json',
    './src/database/sudo.json'
  ]

  const users = new Set()

  for (const file of files) {
    try {
      if (!fs.existsSync(file)) continue

      const data = JSON.parse(fs.readFileSync(file, 'utf8'))
      const list = Array.isArray(data) ? data : data?.sudo

      if (Array.isArray(list)) {
        for (const user of list) {
          const number = normalizeNumber(user)
          if (number) users.add(number)
        }
      }
    } catch {}
  }

  return [...users]
}

export function saveSudo(botId, list) {
  const file = getSudoFile(botId)

  fs.mkdirSync('./database', { recursive: true })
  fs.writeFileSync(file, JSON.stringify(list, null, 2))

  clearConfigCache(file)
  return file
}

export function getTarget(m, args = [], index = 0) {
  let target = ''

  if (m.mentionedJid?.length) {
    target = m.mentionedJid[0]
  } else if (m.quoted?.sender) {
    target = m.quoted.sender
  } else if (args[index]) {
    target = args[index]
  }

  return normalizeNumber(target)
}
