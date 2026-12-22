// STORM CYBER MD - PER-BOT TRANSLATION + SMALL-CAPS FORMATTER

import fs from 'node:fs'
import { translateText } from '../lib/translate.js'

const MAP = {
  a:"ᴀ",b:"ʙ",c:"ᴄ",d:"ᴅ",e:"ᴇ",f:"ғ",
  g:"ɢ",h:"ʜ",i:"ɪ",j:"ᴊ",k:"ᴋ",l:"ʟ",
  m:"ᴍ",n:"ɴ",o:"ᴏ",p:"ᴘ",q:"ǫ",r:"ʀ",
  s:"s",t:"ᴛ",u:"ᴜ",v:"ᴠ",w:"ᴡ",x:"x",
  y:"ʏ",z:"ᴢ"
}

const PROTECTED = /```[\s\S]*?(?:```|$)|`[^`\n]*`|https?:\/\/[^\s<>"'`]+|www\.[^\s<>"'`]+|[\w.+-]+@(?:[\w-]+\.)+[A-Za-z]{2,}/gi

const languageCache = new Map()

function botNumber(sock) {
  return String(
    sock.user?.id || sock.user?.jid || sock.user?.phoneNumber || ''
  ).split('@')[0].split(':')[0].replace(/\D/g, '')
}

function getBotLanguage(sock) {
  const id = botNumber(sock)
  if (!id) return 'en'

  const file = `./database/lang_${id}.json`

  try {
    const modified = fs.statSync(file).mtimeMs
    const cached = languageCache.get(id)

    if (cached && cached.modified === modified) return cached.lang

    const data = JSON.parse(fs.readFileSync(file, 'utf8'))
    const lang = typeof data.lang === 'string' ? data.lang : 'en'

    languageCache.set(id, { modified, lang })
    return lang
  } catch {
    languageCache.delete(id)
    return 'en'
  }
}

export function toSC(value) {
  return String(value).toLowerCase().split('')
    .map(char => MAP[char] || char).join('')
}

export function stormStyle(value) {
  if (typeof value !== 'string' || !value) return value

  let output = ''
  let cursor = 0

  for (const match of value.matchAll(PROTECTED)) {
    output += toSC(value.slice(cursor, match.index))
    output += match[0]
    cursor = match.index + match[0].length
  }

  return output + toSC(value.slice(cursor))
}

async function translateContent(content, language) {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return content

  const result = { ...content }

  const fields = ['text', 'caption']
    .filter(key => typeof result[key] === 'string')

  const translatedFields = await Promise.all(
    fields.map(key => translateText(result[key], language))
  )

  fields.forEach((key, index) => {
    result[key] = translatedFields[index]
  })

  for (const key of [
    'viewOnceMessage',
    'viewOnceMessageV2',
    'viewOnceMessageV2Extension',
    'ephemeralMessage',
    'documentWithCaptionMessage'
  ]) {
    if (result[key]?.message) {
      result[key] = {
        ...result[key],
        message: await translateContent(result[key].message, language)
      }
    }
  }

  return result
}

function styleInteractiveMessage(message) {
  if (!message || typeof message !== 'object') return message

  const result = { ...message }

  for (const key of ['body', 'footer']) {
    if (typeof result[key]?.text === 'string') {
      result[key] = {
        ...result[key],
        text: stormStyle(result[key].text)
      }
    }
  }

  return result
}

function styleContent(content) {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return content

  const result = { ...content }

  for (const key of ['text', 'caption']) {
    if (typeof result[key] === 'string') {
      result[key] = stormStyle(result[key])
    }
  }

  if (result.interactiveMessage) {
    result.interactiveMessage = styleInteractiveMessage(result.interactiveMessage)
  }

  return result
}


const chatEditVersions = new Map()

export function stormWrap(sock) {
  if (!sock || sock.__stormWrapped || typeof sock.sendMessage !== 'function') return sock

  const original = sock.sendMessage.bind(sock)

  sock.sendMessage = async (jid, content, options) => {
    try {
      const language = getBotLanguage(sock)

      if (language === 'en') {
        return original(jid, styleContent(content), options)
      }

      const plainText =
        content &&
        typeof content === 'object' &&
        !Array.isArray(content) &&
        typeof content.text === 'string' &&
        typeof content.caption !== 'string' &&
        !content.interactiveMessage &&
        !content.viewOnceMessage &&
        !content.viewOnceMessageV2 &&
        !content.ephemeralMessage &&
        !content.documentWithCaptionMessage

      if (plainText) {
        const version = (chatEditVersions.get(jid) || 0) +
          (content.edit ? 1 : 0)

        if (content.edit) chatEditVersions.set(jid, version)

        // Send immediately; do not wait for the translation provider.
        const sent = await original(jid, styleContent(content), options)

        const messageKey = content.edit || sent?.key
        if (!messageKey?.id) return sent

        const currentVersion = chatEditVersions.get(jid) || 0

        // Translate in the background and update the same WhatsApp message.
        void (async () => {
          try {
            const translated = await translateText(content.text, language)

            if (!translated || translated === content.text) return
            if ((chatEditVersions.get(jid) || 0) !== currentVersion) return

            await original(jid, {
              text: stormStyle(translated),
              edit: messageKey
            }, options)
          } catch {
            // Keep the immediate message if background translation fails.
          }
        })()

        return sent
      }

      // Preserve the existing behavior for media, captions and other payloads.
      const translated = await translateContent(content, language)
      return original(jid, styleContent(translated), options)

    } catch (error) {
      console.error('[stormStyle] Translation/formatting failed:', error.message)

      try {
        return await original(jid, styleContent(content), options)
      } catch {
        return original(jid, content, options)
      }
    }
  }

  sock.__stormWrapped = true
  return sock
}
