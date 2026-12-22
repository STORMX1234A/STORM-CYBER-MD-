import { createRequire } from 'module';
const require2 = createRequire(import.meta.url);
import { unwrapViewOnce as unwrapReal, downloadViewOnceMedia } from './vv-media.js';
import { getStoredMedia } from './vv-store.js';

const NO_KEY_TEXT = '❌ Could not get view-once media. Send the view-once again and reply immediately with .vv';

function logNoKey(tag, msg, ctx, node) {
  console.log(`[${tag}] NO_KEY`, { stanzaId: ctx?.stanzaId, hasNode: !!node });
}

function unwrapViewOnce(quotedMsg) {
  const u = unwrapReal(quotedMsg);
  const actualMsg = {};
  if (u.type && u.media) actualMsg[`${u.type}Message`] = u.media;
  actualMsg._vvUnwrap = u;
  return { actualMsg, mtype: u.type };
}

async function getViewOnceMedia(ctx, actualMsg, quotedType) {
  try {
    const stanzaId = ctx?.stanzaId;
    const chatId = ctx?._chatId || ctx?.remoteJid || globalThis.__vvChatId || '';
    // 1. Try disk store first (auto-opened)
    if (stanzaId) {
      const stored = getStoredMedia(stanzaId);
      if (stored?.buffer?.length) {
        return { buffer: stored.buffer, mtype: stored.kind, caption: '' };
      }
    }
    // 2. Try direct download
    const sock = globalThis.__vvSock;
    if (!sock || !stanzaId) return null;
    const u = actualMsg?._vvUnwrap || { type: quotedType, cur: actualMsg, media: actualMsg?.[`${quotedType}Message`] };
    // build a proper key
    const key = { id: stanzaId, remoteJid: chatId, participant: ctx?.participant, fromMe: false };
    const buf = await downloadViewOnceMedia(sock, key, u);
    if (!buf?.length) return null;
    return { buffer: buf, mtype: quotedType, caption: '' };
  } catch (e) {
    console.log('[viewOnce] getViewOnceMedia fail', e.message);
    return null;
  }
}

export { unwrapViewOnce, logNoKey, NO_KEY_TEXT, getViewOnceMedia };
