import fs from 'fs'
import { downloadArchiveMedia } from '../lib/archiveMedia.js'

export default {
  name: 'video',
  aliases: ['ytvideo', 'ytmp4'],
  async execute(sock, m, args) {
    const query = args?.join(' ').trim()
    if (!query) return m.reply('Usage: .video video name')

    let result
    try {
      await sock.sendMessage(m.chat, {
        react: { text: '🎥', key: m.key }
      }).catch(() => {})

      result = await downloadArchiveMedia(query, 'video')
      const title = String(result.title || 'STORM video').slice(0, 100)
      const caption = `*STORM CYBER MD — VIDEO*
*Title:* ${title}
*Creator:* ${result.creator}
*Source:* Internet Archive
*Licence:* ${result.license}
*Link:* ${result.sourceUrl}
> Powered by STORM X`

      const video = await fs.promises.readFile(result.file)
      await sock.sendMessage(m.chat, {
        video,
        mimetype: 'video/mp4',
        fileName: 'STORM-CYBER-MD.mp4',
        caption
      }, { quoted: m })
      console.log('[VIDEO] Media sent')
    } catch (error) {
      console.error('[VIDEO ERROR]', error.message)
      await m.reply('No matching licensed video found or media service unavailable.')
    } finally {
      if (result?.file) await fs.promises.unlink(result.file).catch(() => {})
    }
  }
}
