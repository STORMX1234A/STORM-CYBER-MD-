'use strict'
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { correctAndEdit } from './capcut/corrector.js';
const execAsync = promisify(exec);

export const DEFAULT_PHONKS = [
  'https://cdn.pixabay.com/audio/2023/10/29/audio_phonk1.mp3',
];

export function tmpFile(ext = 'mp4') {
  return path.join(os.tmpdir(), `capcut_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`);
}

export async function getDuration(file) {
  try {
    const { stdout } = await execAsync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${file}"`);
    return parseFloat(stdout) || 15;
  } catch { return 15; }
}

export async function editVideo(inputVideo, phonkAudio, outputVideo, opts = {}) {
  await correctAndEdit(inputVideo, phonkAudio, outputVideo, opts);
  return outputVideo;
}

export async function downloadUrl(url, ext = 'mp3') {
  const file = tmpFile(ext);
  const res = await fetch(url);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(file, buf);
  return file;
}

export function cleanup(...files) {
  for (const f of files) { try { if (f && fs.existsSync(f)) fs.unlinkSync(f); } catch {} }
}
