import { downloadContentFromMessage } from '@whiskeysockets/baileys';
export function installVVCache(sock){
  if(sock.__vvCache) return;
  sock.__vvCache = true;
  global.vvBuffer = global.vvBuffer || new Map();
  global.messageCache = global.messageCache || new Map();
  sock.ev.on('messages.upsert', async ({messages})=>{
    for(const msg of messages||[]){
      if(!msg?.key?.id) continue;
      global.messageCache.set(msg.key.id, msg);
      const m = msg.message?.viewOnceMessage?.message || msg.message?.viewOnceMessageV2?.message || msg.message?.viewOnceMessageV2Extension?.message;
      if(!m) continue;
      const media = m.imageMessage || m.videoMessage || m.audioMessage;
      const type = m.imageMessage?'image':m.videoMessage?'video':m.audioMessage?'audio':null;
      if(!media || !type) continue;
      console.log('[VV ARRIVE]', type, 'url=', !!media.url, 'direct=', !!media.directPath, 'keys=', Object.keys(media).join(','));
      if(!media.url && !media.directPath) continue;
      try{
        const stream = await downloadContentFromMessage(media, type);
        let buf = Buffer.concat([]);
        for await(const c of stream) buf = Buffer.concat([buf,c]);
        if(buf.length) global.vvBuffer.set(msg.key.id, {buf, type});
        console.log('[VV SAVED]', msg.key.id, buf.length);
      }catch(e){ console.log('[VV SAVE FAIL]', e.message) }
    }
  });
  console.log('[VV] cache installed');
}
