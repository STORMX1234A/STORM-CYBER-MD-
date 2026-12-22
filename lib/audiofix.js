import fs from 'fs';
import path from 'path';
import os from 'os';
import { exec } from 'child_process';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';

export function unwrap(msg) {
  if (!msg) return null;
  let m = msg;
  for (let i = 0; i < 5; i++) {
    if (m.viewOnceMessage) m = m.viewOnceMessage.message;
    else if (m.viewOnceMessageV2) m = m.viewOnceMessageV2.message;
    else if (m.ephemeralMessage) m = m.ephemeralMessage.message;
    else break;
  }
  return m;
}

export async function getAudioBuffer(m) {
  const ctx = m.message?.extendedTextMessage?.contextInfo || {};
  let quotedRaw = m.quoted?.message || ctx.quotedMessage || null;
  if (!quotedRaw && m.quoted) quotedRaw = m.quoted;
  // also allow direct audio in same message
  if (!quotedRaw && (m.message?.audioMessage || m.message?.videoMessage)) quotedRaw = m.message;
  const q = unwrap(quotedRaw);
  if (!q) return { error: 'no_quoted' };
  let media = null, type = null;
  if (q.audioMessage) { media = q.audioMessage; type = 'audio'; }
  else if (q.videoMessage) { media = q.videoMessage; type = 'video'; }
  else if (q.documentMessage) { media = q.documentMessage; type = 'document'; }
  else return { error: 'no_audio' };
  let buf = Buffer.from([]);
  const stream = await downloadContentFromMessage(media, type);
  for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
  return { buffer: buf, type };
}

export function runFfmpeg(input, filter) {
  return new Promise((resolve, reject) => {
    const out = path.join(os.tmpdir(), `storm_${Date.now()}.mp3`);
    const inp = path.join(os.tmpdir(), `storm_in_${Date.now()}.ogg`);
    fs.writeFileSync(inp, input);
    const cmd = `ffmpeg -y -i "${inp}" -af "${filter}" -vn -c:a libmp3lame -q:a 3 "${out}"`;
    exec(cmd, (err) => {
      try { fs.unlinkSync(inp); } catch {}
      if (err) return reject(err);
      const data = fs.readFileSync(out);
      try { fs.unlinkSync(out); } catch {}
      resolve(data);
    });
  });
}
