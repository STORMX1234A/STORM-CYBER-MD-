import fs from 'fs'
import axios from 'axios'

const PROTECTED = /```[\s\S]*?(?:```|$)|`[^`\n]*`|https?:\/\/[^\s<>"'`]+|www\.[^\s<>"'`]+|[\w.+-]+@(?:[\w-]+\.)+[A-Za-z]{2,}/gi

const SMALL_CAPS = {
  'ᴀ':'a','ʙ':'b','ᴄ':'c','ᴅ':'d','ᴇ':'e','ғ':'f',
  'ɢ':'g','ʜ':'h','ɪ':'i','ᴊ':'j','ᴋ':'k','ʟ':'l',
  'ᴍ':'m','ɴ':'n','ᴏ':'o','ᴘ':'p','ǫ':'q','ʀ':'r',
  'ᴛ':'t','ᴜ':'u','ᴠ':'v','ᴡ':'w','ʏ':'y','ᴢ':'z'
}

function normalizeText(text) {
  return String(text).replace(/[ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀᴛᴜᴠᴡʏᴢ]/g, c => SMALL_CAPS[c] || c)
}

function resolveLanguage(value) {
  const target = String(value ?? '').trim().toLowerCase()

  if (/^[a-z]{2,3}$/.test(target)) return target

  const botId = target.replace(/[^0-9]/g, '')
  if (!botId) return 'en'

  try {
    const data = JSON.parse(fs.readFileSync(`./database/lang_${botId}.json`, 'utf8'))
    return /^[a-z]{2,3}$/.test(data.lang) ? data.lang : 'en'
  } catch {
    return 'en'
  }
}

async function translatePart(text, to) {
  if (!text.trim()) return text

  const prompt = `Translate the following text into the language with ISO code "${to}". Return only the translation. Preserve meaning, names, emojis and formatting. Do not explain or add anything.\n\n${text}`

  const tasks = []
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GEMINI_KEY
  const groqKey = process.env.GROQ_API_KEY

  if (geminiKey) {
    tasks.push((async () => {
      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1 }
        },
        { timeout: 25000 }
      )

      const result = response.data?.candidates?.[0]?.content?.parts
        ?.map(part => part.text || '').join('')

      if (!result?.trim()) throw new Error('Empty Gemini response')
      return result.trim()
    })())
  }

  if (groqKey) {
    tasks.push((async () => {
      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'qwen/qwen3.8-27b',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.1,
          max_tokens: 1000
        },
        {
          headers: { Authorization: `Bearer ${groqKey}` },
          timeout: 25000
        }
      )

      const result = response.data?.choices?.[0]?.message?.content
      if (!result?.trim()) throw new Error('Empty Groq response')
      return result.trim()
    })())
  }

  if (!tasks.length) throw new Error('No translation provider configured')

  try {
    return await Promise.any(tasks)
  } catch {
    throw new Error('All translation providers failed')
  }
}

async function translateUncached(text, to = 'en') {
  if (typeof text !== 'string' || !text) return text

  const language = resolveLanguage(to)
  if (language === 'en') return text

  try {
    const source = normalizeText(text)
    let output = ''
    let cursor = 0

    for (const match of source.matchAll(PROTECTED)) {
      output += await translatePart(source.slice(cursor, match.index), language)
      output += match[0]
      cursor = match.index + match[0].length
    }

    output += await translatePart(source.slice(cursor), language)
    return output
  } catch (error) {
    console.error('[Language] Translation failed:', error.message)
    return text
  }
}


const translationCache = new Map()
const pendingTranslations = new Map()
const MAX_CACHE = 500

export async function translateText(text, to = 'en') {
  if (typeof text !== 'string' || !text) return text

  const language = resolveLanguage(to)
  if (language === 'en') return text

  const key = `${language}:${text}`

  if (translationCache.has(key)) return translationCache.get(key)
  if (pendingTranslations.has(key)) return pendingTranslations.get(key)

  const task = translateUncached(text, language).then(result => {
    if (result !== text) {
      if (translationCache.size >= MAX_CACHE) {
        translationCache.delete(translationCache.keys().next().value)
      }
      translationCache.set(key, result)
    }
    return result
  }).finally(() => pendingTranslations.delete(key))

  pendingTranslations.set(key, task)
  return task
}

export default translateText

