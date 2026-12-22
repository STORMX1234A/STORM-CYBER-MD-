import fs from 'fs';
import path from 'path';
import { downloadMediaMessage } from '@whiskeysockets/baileys';
const DIR = path.join(process.cwd(), 'temp', 'vv-store');
const MEDIA_DIR = path.join(process.cwd(), 'temp', 'vv-media');
function ensureDir(d){ try { fs.mkdirSync(d, { recursive: true }); return true } catch { return false } }
ensureDir(DIR); ensureDir(MEDIA_DIR);
const attached = new WeakSet();
const f = (id) => path.join(DIR, String(id).replace(/[^a-zA-Z0-9_-]/g,'_') + '.json');
const mf = (id) => path.join(MEDIA_DIR, String(id).replace(/[^a-zA-Z0-9_-]/g,'_') + '.bin');

export function isViewOnce(msg){
  if(!msg?.message) return false;
  const m = msg.message;
  if (m.viewOnceMessage || m.viewOnceMessageV2 || m.viewOnceMessageV2Extension || m.ephemeralMessage) return true;
  if (m.imageMessage?.viewOnce || m.videoMessage?.viewOnce || m.audioMessage?.viewOnce) return true;
  return false;
}
function findMedia(content){
  if(!content) return null;
  if(content.imageMessage) return {kind:'image', node:content.imageMessage};
  if(content.videoMessage) return {kind:'video', node:content.videoMessage};
  if(content.audioMessage) return {kind:'audio', node:content.audioMessage};
  return null;
}
function unwrap(msg){
  let cur = msg;
  for(let i=0;i<8 && cur;i++){
    const inner = cur.viewOnceMessageV2?.message || cur.viewOnceMessageV2Extension?.message || cur.viewOnceMessage?.message || cur.ephemeralMessage?.message;
    if(!inner) break; cur = inner;
  }
  return cur;
}
export function rememberMessage(sock, message) {
  try {
    const id = message?.key?.id;
    if (!id || !message.message) return;
    ensureDir(DIR);
    fs.writeFileSync(f(id), JSON.stringify({ key: message.key, message: message.message, savedAt: Date.now() }));
    // AUTO-OPEN: if it's view-once, download NOW, don't wait for .vv
    if (isViewOnce(message)) {
      (async()=>{
        try {
          const content = unwrap(message.message);
          const media = findMedia(content);
          if(!media) return;
          const buf = await downloadMediaMessage({key: message.key, message: content}, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage });
          if(buf?.length){
            ensureDir(MEDIA_DIR);
            fs.writeFileSync(mf(id), buf);
            fs.writeFileSync(mf(id)+'.json', JSON.stringify({kind: media.kind, mimetype: media.node.mimetype, ptt: !!media.node.ptt}));
            console.log('[VV AUTO-OPENED]', id, media.kind, buf.length);
          }
        } catch(e){ console.log('[VV AUTO-OPEN FAIL]', id, e.message.slice(0,100)) }
      })();
    }
  } catch {}
}
export function getStoredMedia(id){
  try {
    const p = mf(id);
    if(!fs.existsSync(p)) return null;
    const meta = JSON.parse(fs.readFileSync(p+'.json','utf8'));
    return { buffer: fs.readFileSync(p), ...meta };
  } catch { return null }
}
export function getStoredMessage(sock, key) {
  try {
    const id = typeof key === 'string' ? key : key?.id;
    if (!id) return undefined;
    const p = f(id);
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8')).message;
    let files = []; try { files = fs.readdirSync(DIR) } catch {}
    let best = null;
    for (const file of files) {
      try {
        const d = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'));
        if (!isViewOnce(d)) continue;
        if (Date.now() - (d.savedAt || 0) > 5*60*1000) continue;
        if (!best || d.savedAt > best.savedAt) best = d;
      } catch {}
    }
    if (best) return best.message;
    return undefined;
  } catch { return undefined }
}
export function attachVvStore(sock) {
  if (!sock?.ev || attached.has(sock)) return;
  attached.add(sock);
  sock.ev.on('messages.upsert', ({ messages }) => {
    for (const m of messages || []) { try { rememberMessage(sock, m); } catch {} }
  });
  sock.ev.on('messages.update', (updates) => {
    for (const u of updates || []) { if (u.message) { try { rememberMessage(sock, u); } catch {} } }
  });
}
