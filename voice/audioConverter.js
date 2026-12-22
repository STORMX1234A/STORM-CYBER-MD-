import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export async function convertWavToOgg(wavBuffer) {
  const folder = await fs.mkdtemp(
    path.join(os.tmpdir(), 'storm-voice-')
  )

  const id = randomUUID()
  const input = path.join(folder, `${id}.wav`)
  const output = path.join(folder, `${id}.ogg`)

  try {
    await fs.writeFile(input, wavBuffer)

    await execFileAsync('ffmpeg', [
      '-y',
      '-i', input,
      '-vn',
      '-c:a', 'libopus',
      '-b:a', '32k',
      '-vbr', 'on',
      '-application', 'voip',
      output
    ])

    return await fs.readFile(output)
  } finally {
    await fs.rm(folder, { recursive: true, force: true })
  }
}
