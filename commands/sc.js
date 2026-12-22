'use strict'

import fs from 'fs'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'

import {
  prepareWAMessageMedia,
  downloadContentFromMessage
} from '@whiskeysockets/baileys'
import { generateWAMessageFromContent } from '@whiskeysockets/baileys/lib/Utils/messages.js'

const execFileAsync = promisify(execFile)

function unwrap(message) {
  if (!message) return null

  if (message.ephemeralMessage) {
    return unwrap(message.ephemeralMessage.message)
  }

  if (message.viewOnceMessage) {
    return unwrap(message.viewOnceMessage.message)
  }

  if (message.viewOnceMessageV2) {
    return unwrap(message.viewOnceMessageV2.message)
  }

  if (message.documentWithCaptionMessage) {
    return unwrap(message.documentWithCaptionMessage.message)
  }

  return message
}

async function downloadVideo(videoMessage) {
  const stream = await downloadContentFromMessage(
    videoMessage,
    'video'
  )

  const chunks = []

  for await (const chunk of stream) {
    chunks.push(chunk)
  }

  return Buffer.concat(chunks)
}

async function addPackMetadata(inputPath, outputPath) {
  const json = Buffer.from(JSON.stringify({
    'sticker-pack-id': 'storm-x-sound',
    'sticker-pack-name': 'STORM X SOUND',
    'sticker-pack-publisher': 'https://t.me/Cyber_advanced_md_bot',
    emojis: ['🔊']
  }))

  const header = Buffer.from([
    0x49, 0x49, 0x2A, 0x00,
    0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57,
    0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00,
    0x00, 0x00
  ])

  header.writeUIntLE(json.length, 14, 4)

  const exifPath = path.join(
    path.dirname(inputPath),
    'sticker-exif.bin'
  )

  fs.writeFileSync(exifPath, Buffer.concat([header, json]))

  await execFileAsync('webpmux', [
    '-set', 'exif',
    exifPath,
    inputPath,
    '-o', outputPath
  ])
}

export default {
  name: 'sc',
  aliases: [],
  description: 'Create a sound sticker from a replied video',

  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid

    if (!chatId) return

    const full = m.message || m.msg || m

    const context =
      full?.extendedTextMessage?.contextInfo ||
      m?.contextInfo ||
      m?.msg?.contextInfo ||
      {}

    const quotedRaw =
      context.quotedMessage ||
      m?.quotedMessage ||
      m?.quoted?.message ||
      m?.quoted ||
      null

    const quoted = unwrap(quotedRaw)

    const video =
      quoted?.videoMessage ||
      m?.quoted?.videoMessage ||
      null

    if (!video) {
      return sock.sendMessage(chatId, {
        text: 'Reply to a video with .sc to create a sound sticker.'
      }, { quoted: m })
    }

    if (
      typeof sock.waUploadToServer !== 'function' ||
      typeof sock.relayMessage !== 'function'
    ) {
      return sock.sendMessage(chatId, {
        text: 'This WhatsApp connection does not support the required media upload functions.'
      }, { quoted: m })
    }

    const tempRoot = path.join(process.cwd(), 'temp')

    fs.mkdirSync(tempRoot, { recursive: true })

    const workDir = fs.mkdtempSync(
      path.join(tempRoot, 'storm-sc-')
    )

    const input = path.join(workDir, 'input.mp4')
    const webp = path.join(workDir, 'sticker.webp')
    const finalWebp = path.join(workDir, 'final.webp')
    const audio = path.join(workDir, 'sound.ogg')

    try {
      await sock.sendMessage(chatId, {
        text: 'Preparing your sound sticker...'
      }, { quoted: m })

      const videoBuffer = await downloadVideo(video)

      if (!videoBuffer.length) {
        throw new Error('The video download was empty.')
      }

      fs.writeFileSync(input, videoBuffer)

      const audioCheck = await execFileAsync('ffprobe', [
        '-v', 'error',
        '-select_streams', 'a:0',
        '-show_entries', 'stream=codec_type',
        '-of', 'csv=p=0',
        input
      ])

      if (!audioCheck.stdout.trim()) {
        throw new Error('The replied video has no audio track.')
      }

      await execFileAsync('ffmpeg', [
        '-y',
        '-i', input,
        '-map', '0:v:0',
        '-vf',
        'fps=15,scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
        '-an',
        '-t', '5',
        '-vcodec', 'libwebp',
        '-lossless', '0',
        '-q:v', '65',
        '-loop', '0',
        '-preset', 'default',
        '-vsync', '0',
        '-f', 'webp',
        webp
      ])

      await execFileAsync('ffmpeg', [
        '-y',
        '-i', input,
        '-map', '0:a:0',
        '-vn',
        '-t', '5',
        '-c:a', 'libopus',
        '-b:a', '64k',
        '-ac', '1',
        '-ar', '48000',
        '-application', 'audio',
        audio
      ])

      try {
        await addPackMetadata(webp, finalWebp)
      } catch (error) {
        console.log('[SC] EXIF metadata skipped:', error.message)
        fs.copyFileSync(webp, finalWebp)
      }

      const stickerBuffer = fs.readFileSync(finalWebp)
      const audioBuffer = fs.readFileSync(audio)

      if (!stickerBuffer.length || !audioBuffer.length) {
        throw new Error('Sticker or audio conversion produced an empty file.')
      }

      console.log('[SC] Sticker bytes:', stickerBuffer.length)
      console.log('[SC] Audio bytes:', audioBuffer.length)

      const stickerUpload = await prepareWAMessageMedia(
        { sticker: stickerBuffer },
        { upload: sock.waUploadToServer }
      )

      const audioUpload = await prepareWAMessageMedia(
        {
          audio: audioBuffer,
          mimetype: 'audio/ogg; codecs=opus',
          ptt: false
        },
        { upload: sock.waUploadToServer }
      )

      if (!stickerUpload?.stickerMessage || !audioUpload?.audioMessage) {
        throw new Error('Baileys did not prepare both media messages.')
      }

      const userJid = sock.user?.id
      if (!userJid) {
        throw new Error('WhatsApp account ID is unavailable.')
      }

      const stickerMessage = {
        ...stickerUpload.stickerMessage,
        audioMessage: audioUpload.audioMessage
      }

      const content = {
        audioStickerMessage: {
          message: {
            stickerMessage
          }
        }
      }

      const waMessage = generateWAMessageFromContent(
        chatId,
        content,
        { userJid }
      )

      if (!waMessage?.message || !waMessage?.key?.id) {
        throw new Error('Could not generate the sound-sticker message.')
      }

      await sock.relayMessage(chatId, waMessage.message, {
        messageId: waMessage.key.id
      })

      console.log('[SC] Sound sticker relay completed.')

    } catch (error) {
      console.error('[SC] Error:', error)

      await sock.sendMessage(chatId, {
        text: `Sound sticker failed: ${error.message}`
      }, { quoted: m })

    } finally {
      try {
        fs.rmSync(workDir, {
          recursive: true,
          force: true
        })
      } catch (error) {
        console.log('[SC] Temporary-file cleanup failed:', error.message)
      }
    }
  }
}
