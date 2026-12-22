import fs from 'node:fs'
import path from 'node:path'

const settingsDir = path.resolve('./database/voice_settings')

function botKey(botId) {
  const id = String(botId || '').replace(/\D/g, '')
  if (!id) throw new Error('Bot number not available')
  return id
}

function settingsFile(botId) {
  return path.join(settingsDir, `voice_${botKey(botId)}.json`)
}

export function getVoiceSettings(botId) {
  const file = settingsFile(botId)

  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'))

    return {
      voice: data.voice === 'male' ? 'male' : 'female'
    }
  } catch {
    return { voice: 'female' }
  }
}

export function saveVoiceSettings(botId, settings = {}) {
  fs.mkdirSync(settingsDir, { recursive: true })

  const voice = settings.voice === 'male' ? 'male' : 'female'
  const file = settingsFile(botId)
  const temp = `${file}.${process.pid}.tmp`

  fs.writeFileSync(temp, JSON.stringify({ voice }, null, 2))
  fs.renameSync(temp, file)

  return { voice }
}

export function getRequestedVoice(text, botId) {
  const message = String(text || '').toLowerCase()

  if (/\b(male|man|bro|boy|guy)\b/.test(message)) {
    return 'male'
  }

  if (/\b(female|woman|girl|lady)\b/.test(message)) {
    return 'female'
  }

  return getVoiceSettings(botId).voice
}
