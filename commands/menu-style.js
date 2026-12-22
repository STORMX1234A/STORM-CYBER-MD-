'use strict'

import fs from 'fs'
import path from 'path'
import { isBotOwner, getBotId } from '../lib/sudoStore.js'

const styles = ['classic', 'boxes', 'buttons', 'list']

function getText(m, ctx) {
  return String(
    ctx?.body ||
    ctx?.text ||
    m?.body ||
    m?.text ||
    m?.message?.conversation ||
    m?.message?.extendedTextMessage?.text ||
    ''
  ).trim()
}

export default {
  name: 'menu-style',
  alias: ['menustyle'],

  execute: async (sock, m, ctx) => {
    const chat = m.chat || m.key?.remoteJid
    const quoted = m.key ? m : undefined

    const allowed = isBotOwner(sock, m) || m.isSubBotOwner === true

    if (!allowed) {
      return sock.sendMessage(chat, {
        text: 'Only the connected bot owner can change this menu style.'
      }, { quoted })
    }

    const botId = getBotId(sock)
    if (!botId) {
      return sock.sendMessage(chat, {
        text: 'Could not identify this connected bot.'
      }, { quoted })
    }

    const file = path.resolve(
      process.cwd(),
      'database',
      `menu_style_${botId}.json`
    )

    const text = getText(m, ctx)
    const match = text.match(/menu[- ]?style\s+([a-z]+)/i)
    const requested = String(
      ctx?.args?.[0] ||
      m?.args?.[0] ||
      match?.[1] ||
      ''
    ).toLowerCase()

    if (!requested) {
      let current = 'classic'
      try {
        if (fs.existsSync(file)) {
          const saved = JSON.parse(fs.readFileSync(file, 'utf8'))
          if (styles.includes(saved.style)) current = saved.style
        }
      } catch {}

      return sock.sendMessage(chat, {
        text:
          `*MENU STYLE SETTINGS*\n\n` +
          `Current style: *${current}*\n\n` +
          `Available styles:\n` +
          styles.map(style => `• ${style}`).join('\n') +
          `\n\nExample: .menu-style boxes`
      }, { quoted })
    }

    if (!styles.includes(requested)) {
      return sock.sendMessage(chat, {
        text: `Invalid style.\n\nAvailable: ${styles.join(', ')}`
      }, { quoted })
    }

    try {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(
        file,
        JSON.stringify({ style: requested }, null, 2)
      )

      return sock.sendMessage(chat, {
        text: `Menu style saved: *${requested}*`
      }, { quoted })
    } catch (error) {
      console.error('[MENU STYLE SAVE]', error)
      return sock.sendMessage(chat, {
        text: 'Could not save the menu style.'
      }, { quoted })
    }
  }
}
