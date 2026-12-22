import { generateSpeech } from './tts.js'
import { convertWavToOgg } from './audioConverter.js'

function splitText(text, maxLength = 200) {
  const words = String(text || '').trim().split(/\s+/)
  const chunks = []
  let current = ''

  for (const word of words) {
    if (word.length > maxLength) {
      if (current) {
        chunks.push(current)
        current = ''
      }

      for (let i = 0; i < word.length; i += maxLength) {
        chunks.push(word.slice(i, i + maxLength))
      }

      continue
    }

    const next = current ? `${current} ${word}` : word

    if (next.length > maxLength) {
      if (current) chunks.push(current)
      current = word
    } else {
      current = next
    }
  }

  if (current) chunks.push(current)

  return chunks
}

export async function sendVoiceNote(
  sock,
  chat,
  text,
  voiceType = 'female',
  quotedMessage = null
) {
  const chunks = splitText(text)

  if (!chunks.length) {
    throw new Error('No text to convert into a voice note')
  }

  for (let i = 0; i < chunks.length; i++) {
    const wav = await generateSpeech(chunks[i], voiceType)
    const ogg = await convertWavToOgg(wav)

    const options = i === 0 && quotedMessage
      ? { quoted: quotedMessage }
      : {}

    await sock.sendMessage(
      chat,
      {
        audio: ogg,
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true
      },
      options
    )
  }

  return true
}
