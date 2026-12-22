import fs from 'fs'
import { downloadYouTubeAudio } from './youtubeAudio.js'
import { downloadArchiveMedia } from './archiveMedia.js'

export async function downloadStormAudio(query) {
  try {
    const result = await downloadYouTubeAudio(query)
    return { ...result, source: 'YouTube' }
  } catch (youtubeError) {
    console.log('[AUDIO] YouTube unavailable; trying licensed archive audio')

    try {
      const result = await downloadArchiveMedia(query, 'audio')
      const identifier = result.sourceUrl.split('/').pop()

      return {
        ...result,
        source: 'Internet Archive (CC BY 4.0)',
        thumbnail: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
        cleanup: () => fs.promises.unlink(result.file).catch(() => {})
      }
    } catch (archiveError) {
      throw new Error(
        `YouTube and licensed archive fallback failed: ${archiveError.message}`
      )
    }
  }
}
