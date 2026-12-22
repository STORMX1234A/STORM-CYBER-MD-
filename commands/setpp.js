'use strict'
import { downloadContentFromMessage } from '@whiskeysockets/baileys';

function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}

function withTimeout(promise, ms, label){
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(label + ' timed out')), ms))
  ])
}

function getImage(msg){
  if(!msg) return null;
  if(msg.imageMessage) return msg.imageMessage;
  if(msg.viewOnceMessageV2?.message?.imageMessage) return msg.viewOnceMessageV2.message.imageMessage;
  if(msg.viewOnceMessage?.message?.imageMessage) return msg.viewOnceMessage.message.imageMessage;
  if(msg.extendedTextMessage?.contextInfo?.quotedMessage) return getImage(msg.extendedTextMessage.contextInfo.quotedMessage);
  return null;
}

function cleanNum(jid){ if(!jid) return ''; return String(jid).split('@')[0].split(':')[0].replace(/[^0-9]/g,''); }

// Manual PP update - bypasses sock.updateProfilePicture hang
async function updatePPManual(sock, jid, buf){
  const base64 = buf.toString('base64');
  // w:profile:picture - WhatsApp's real PP endpoint
  return await sock.query({
    tag: 'iq',
    attrs: { to: jid, type: 'set', xmlns: 'w:profile:picture', id: sock.generateMessageTag() },
    content: [{ tag: 'picture', attrs: { type: 'image' }, content: Buffer.from(base64, 'base64') }]
  });
}

export default {
  name: "setpp",
  description: "Set YOUR subbot PP - subbot system",
  aliases: ["setpfp", "botpp", "changepp"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const botNum = cleanNum(sock.user?.id || '');
      const senderJid = m.sender || m.key?.participant || m.key?.participantAlt || m.key?.remoteJid || '';
      const senderNum = cleanNum(senderJid);
      console.log('[setpp subbot] bot:', botNum, 'sender:', senderNum, 'raw user.id:', sock.user?.id);

      let imgMsg = getImage(m.message);
      if(!imgMsg && m.quoted?.message) imgMsg = getImage(m.quoted.message);
      if(!imgMsg && m.message?.extendedTextMessage?.contextInfo?.quotedMessage) imgMsg = getImage(m.message.extendedTextMessage.contextInfo.quotedMessage);

      if(!imgMsg) return await sock.sendMessage(chatId, { text: `❌ ${toSC("reply to an image")} .setpp\n${toSC("this changes your subbot pp, not main bot")}\n${footer}` }, { quoted: m });

      await sock.sendMessage(chatId, { text: `⏳ ${toSC("setting your subbot pp")}...` }, { quoted: m });

      const stream = await withTimeout(downloadContentFromMessage(imgMsg, 'image'), 15000, 'download');
      let buf = Buffer.alloc(0);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);

      if(!buf.length) throw new Error('empty image');
      if(buf.length > 2000000) throw new Error('image too big - use image under 2MB');

      // FIX 1: STRIP :xx DEVICE PART - THIS WAS THE TIMEOUT
      // 256xxx:12@s.whatsapp.net -> 256xxx@s.whatsapp.net
      const cleanJid = `${botNum}@s.whatsapp.net`;
      const rawJid = sock.user?.id;
      console.log('[setpp] trying cleanJid:', cleanJid, 'rawJid:', rawJid);

      let done = false;
      let lastErr = null;

      // TRY 1: clean JID (most subbots need this)
      try {
        await withTimeout(sock.updateProfilePicture(cleanJid, buf), 15000, 'update pp clean');
        done = true;
        console.log('[setpp] success with cleanJid');
      } catch(e){ lastErr = e; console.log('[setpp] cleanJid failed:', e.message); }

      // TRY 2: raw JID (some Baileys versions need this)
      if(!done && rawJid && rawJid !== cleanJid){
        try {
          await withTimeout(sock.updateProfilePicture(rawJid, buf), 15000, 'update pp raw');
          done = true;
          console.log('[setpp] success with rawJid');
        } catch(e){ lastErr = e; console.log('[setpp] rawJid failed:', e.message); }
      }

      // TRY 3: manual IQ query - bypasses Baileys bug completely
      if(!done){
        try {
          await withTimeout(updatePPManual(sock, cleanJid, buf), 15000, 'update pp manual');
          done = true;
          console.log('[setpp] success with manual IQ');
        } catch(e){ lastErr = e; console.log('[setpp] manual failed:', e.message); }
      }

      if(!done) throw lastErr || new Error('all pp methods failed');

      await sock.sendMessage(chatId, { image: buf, caption: `✅ ${toSC("your subbot pp updated")}\n🤖 +${botNum}\n\n${footer}` }, { quoted: m });

    } catch(e){
      console.log('[setpp subbot]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}: ${String(e.message||e).slice(0,150)}\n${toSC("try smaller jpg image, not png / sticker")}\n${footer}` }, { quoted: m });
    }
  }
};
