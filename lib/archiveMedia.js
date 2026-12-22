import fs from 'fs'
import path from 'path'

const LICENSE = 'http://creativecommons.org/licenses/by/4.0/'
const API = 'https://archive.org'

export async function downloadArchiveMedia(query, type = 'audio') {
  const words = String(query || '').match(/[\p{L}\p{N}]+/gu) || []
  if (!words.length) throw new Error('Enter a search term')

  const mediaType = type === 'video' ? 'movies' : 'audio'
  const extensions = type === 'video' ? ['mp4'] : ['mp3']
  const maxBytes = type === 'video' ? 45 * 1024 * 1024 : 25 * 1024 * 1024
  const titleQuery = words.slice(0, 8).map(w => `"${w}"`).join(' AND ')
  const q = `mediatype:${mediaType} AND licenseurl:"${LICENSE}" AND title:(${titleQuery})`

  const params = new URLSearchParams({
    q,
    rows: '20',
    output: 'json'
  })
  for (const field of ['identifier', 'title', 'creator', 'licenseurl']) {
    params.append('fl[]', field)
  }

  const searchResponse = await fetch(`${API}/advancedsearch.php?${params}`, {
    signal: AbortSignal.timeout(20000),
    headers: { 'User-Agent': 'STORM-CYBER-MD/1.0' }
  })
  if (!searchResponse.ok) throw new Error('Media search service unavailable')

  const searchData = await searchResponse.json()
  const docs = searchData?.response?.docs || []
  if (!docs.length) throw new Error('No matching CC BY 4.0 media found')

  const queryWords = words.map(w => w.toLowerCase())
  const ranked = docs.map(doc => {
    const title = String(doc.title || '').toLowerCase()
    const matches = queryWords.filter(w => title.includes(w)).length
    return { ...doc, score: matches / queryWords.length }
  }).filter(doc =>
    doc.score >= (queryWords.length === 1 ? 1 : 0.5) &&
    doc.licenseurl === LICENSE &&
    doc.identifier
  ).sort((a, b) => b.score - a.score)

  if (!ranked.length) throw new Error('No sufficiently close licensed title found')

  for (const item of ranked.slice(0, 12)) {
    let metadata
    try {
      const response = await fetch(
        `${API}/metadata/${encodeURIComponent(item.identifier)}`,
        { signal: AbortSignal.timeout(20000) }
      )
      if (!response.ok) continue
      metadata = await response.json()
    } catch {
      continue
    }

    const meta = metadata?.metadata || {}
    const license = Array.isArray(meta.licenseurl) ? meta.licenseurl[0] : meta.licenseurl
    if (license !== LICENSE) continue

    const files = (metadata?.files || [])
      .filter(file => {
        const ext = path.extname(file.name || '').slice(1).toLowerCase()
        const size = Number(file.size || 0)
        return extensions.includes(ext) &&
          size > 0 &&
          size <= maxBytes &&
          !file.name?.includes('/')
      })
      .sort((a, b) => Number(a.size) - Number(b.size))

    for (const mediaFile of files) {
      const mediaUrl = `${API}/download/${encodeURIComponent(item.identifier)}/${encodeURIComponent(mediaFile.name)}`
      let response
      try {
        response = await fetch(mediaUrl, {
          signal: AbortSignal.timeout(90000)
        })
        if (!response.ok) continue

        const contentType = (response.headers.get('content-type') || '').toLowerCase()
        if (type === 'audio' && contentType && !contentType.includes('audio/') && !contentType.includes('octet-stream')) continue
        if (type === 'video' && contentType && !contentType.includes('video/') && !contentType.includes('octet-stream')) continue

        const buffer = Buffer.from(await response.arrayBuffer())
        if (!buffer.length || buffer.length > maxBytes) continue

        const tempDir = path.join(process.cwd(), 'temp')
        await fs.promises.mkdir(tempDir, { recursive: true })
        const file = path.join(tempDir, `storm_${type}_${process.pid}_${Date.now()}.${extensions[0]}`)
        await fs.promises.writeFile(file, buffer)

        return {
          file,
          title: meta.title || item.title || query,
          creator: meta.creator || item.creator || 'Unknown creator',
          duration: mediaFile.length || meta.runtime || null,
          sourceUrl: `https://archive.org/details/${encodeURIComponent(item.identifier)}`,
          license: 'CC BY 4.0'
        }
      } catch {
        continue
      }
    }
  }

  throw new Error('No downloadable matching licensed media file found')
}
