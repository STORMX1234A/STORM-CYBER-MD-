import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'

const run = promisify(execFile)

export async function downloadYouTubeAudio(query) {
  const { stdout } = await run('yt-dlp', [
    '--dump-single-json',
    '--flat-playlist',
    '--no-warnings',
    '--skip-download',
    `ytsearch1:${query}`
  ], { timeout: 60000, maxBuffer: 20 * 1024 * 1024 })

  const data = JSON.parse(stdout)
  const entry = data.entries?.[0] || data
  const url = entry.webpage_url || entry.original_url ||
    (entry.id ? `https://www.youtube.com/watch?v=${entry.id}` : null)

  if (!url) throw new Error('No playable search result found')

  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'storm-audio-'))

  try {
    await run('yt-dlp', [
      '-f', 'ba',
      '-x',
      '--audio-format', 'mp3',
      '--no-playlist',
      '--no-warnings',
      '-o', path.join(dir, '%(id)s.%(ext)s'),
      url
    ], { timeout: 180000, maxBuffer: 20 * 1024 * 1024 })

    const files = await fs.promises.readdir(dir)
    const filename = files.find(name => name.endsWith('.mp3'))
    if (!filename) throw new Error('MP3 conversion did not produce a file')

    return {
      file: path.join(dir, filename),
      title: entry.title || query,
      creator: entry.uploader || entry.artist || entry.channel || 'Unknown',
      sourceUrl: url,
      thumbnail: entry.thumbnail || entry.thumbnails?.at(-1)?.url || null,
      cleanup: () => fs.promises.rm(dir, { recursive: true, force: true })
    }
  } catch (error) {
    await fs.promises.rm(dir, { recursive: true, force: true }).catch(() => {})
    throw error
  }
}
