import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { translateText } from '../lib/translate.js';
import config from '../config.js';
function toSC(s) {
  const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
  return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
}
function unwrap(msg) {
  if (!msg) return null;
  let m = msg;
  for (let i = 0; i < 5; i++) {
    if (m.viewOnceMessage) m = m.viewOnceMessage.message;
    else if (m.viewOnceMessageV2) m = m.viewOnceMessageV2.message;
    else if (m.ephemeralMessage) m = m.ephemeralMessage.message;
    else if (m.viewOnceMessageV2Extension) m = m.viewOnceMessageV2Extension.message;
    else break;
  }
  return m;
}
export default {
  name: "vv3",
  aliases: ["vvv3", "viewonce3", "cybervv3"],
  description: "Send normal media to inbox and here",
  execute: async (sock, m, args) => {
    const toNum = (jid) => { if (!jid) return ''; return String(jid).split('@')[0].split(':')[0].replace(/[^0-9]/g, ''); };
    try {
      const botNum = toNum(sock.user?.id);
      const sender = m.sender || m.key?.participant || m.key?.remoteJid || "";
      const senderNum = toNum(sender);
      let isOwner = senderNum === botNum;
      if (m.isOwner === true) isOwner = true;
      const isSudo = config.SUDO ? config.SUDO.includes(senderNum) || config.SUDO.includes(sender) || config.SUDO.includes(m.sender) : false;
      const isSubBot = m.isSubBot || false;
      if (isSubBot) { const sessionOwner = toNum(m.botNumber || botNum); if (senderNum === sessionOwner) isOwner = true; }
      const t = async (txt) => { try { return await translateText(txt, botNum); } catch { return txt; } };
      if (!isOwner && !isSudo && !isSubBot) {
        await sock.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
        await sock.sendMessage(m.chat, { text: await t(`${toSC("quantum clearance required")}\n${toSC("owner or sudo or subbot only")}\n> ${toSC("powered by storm")} 𝐗`) }, { quoted: m });
        return;
      }
      const ctx = m.message?.extendedTextMessage?.contextInfo || {};
      let quotedRaw = m.quoted?.message || ctx.quotedMessage || null;
      if (!quotedRaw && m.quoted) quotedRaw = m.quoted;
      const quotedMsgObj = unwrap(quotedRaw);
      if (!quotedMsgObj || (!quotedMsgObj.imageMessage && !quotedMsgObj.videoMessage && !quotedMsgObj.audioMessage && !quotedMsgObj.documentMessage && !quotedMsgObj.stickerMessage)) {
        await sock.sendMessage(m.chat, { text: await t(`${toSC("reply to a photo / video / voice")}\n> ${toSC("powered by storm")} 𝐗`) }, { quoted: m });
        return;
      }
      await sock.sendMessage(m.chat, { react: { text: "✔️", key: m.key } });
      let typeName = null, dlType = null;
      if (quotedMsgObj.imageMessage) { typeName = "imageMessage"; dlType = "image"; }
      else if (quotedMsgObj.videoMessage) { typeName = "videoMessage"; dlType = "video"; }
      else if (quotedMsgObj.audioMessage) { typeName = "audioMessage"; dlType = "audio"; }
      else if (quotedMsgObj.documentMessage) { typeName = "documentMessage"; dlType = "document"; }
      else if (quotedMsgObj.stickerMessage) { typeName = "stickerMessage"; dlType = "sticker"; }
      let buffer = Buffer.from([]);
      try {
        const stream = await downloadContentFromMessage(quotedMsgObj[typeName], dlType);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
      } catch (e1) {
        console.log('[vv3 download fail]', e1.message);
        await sock.sendMessage(m.chat, { text: await t(`${toSC("download failed")}\n${e1.message}\n> ${toSC("powered by storm")} 𝐗`) }, { quoted: m });
        return;
      }
      if (!buffer.length) {
        await sock.sendMessage(m.chat, { text: await t(`${toSC("empty file")}\n> ${toSC("powered by storm")} 𝐗`) }, { quoted: m });
        return;
      }
      const inbox = senderNum + "@s.whatsapp.net";
      const caption1 = await t(`${toSC("cyber vvv")}\n${toSC("vv pulled to ur inbox successfully")}\n${toSC("image out in real quality")}\n> ${toSC("powered by storm")} 𝐗`);
      const caption2 = await t(`${toSC("cyber vvv")}\n${toSC("vv pulled both to inbox and here")}\n${toSC("real quality unlocked")}\n> ${toSC("powered by storm")} 𝐗`);
      if (typeName === "imageMessage") {
        await sock.sendMessage(inbox, { image: buffer, caption: caption1 });
        await sock.sendMessage(m.chat, { image: buffer, caption: caption2 }, { quoted: m });
      } else if (typeName === "videoMessage") {
        await sock.sendMessage(inbox, { video: buffer, caption: caption1, mimetype: 'video/mp4' });
        await sock.sendMessage(m.chat, { video: buffer, caption: caption2, mimetype: 'video/mp4' }, { quoted: m });
      } else if (typeName === "audioMessage") {
        await sock.sendMessage(inbox, { audio: buffer, mimetype: 'audio/mp4', ptt: quotedMsgObj.audioMessage.ptt || false });
        await sock.sendMessage(inbox, { text: caption1 });
        await sock.sendMessage(m.chat, { audio: buffer, mimetype: 'audio/mp4', ptt: quotedMsgObj.audioMessage.ptt || false }, { quoted: m });
      } else if (typeName === "documentMessage") {
        await sock.sendMessage(inbox, { document: buffer, mimetype: quotedMsgObj.documentMessage.mimetype || 'application/octet-stream', fileName: quotedMsgObj.documentMessage.fileName || 'file', caption: caption1 });
        await sock.sendMessage(m.chat, { document: buffer, mimetype: quotedMsgObj.documentMessage.mimetype || 'application/octet-stream', fileName: quotedMsgObj.documentMessage.fileName || 'file', caption: caption2 }, { quoted: m });
      } else if (typeName === "stickerMessage") {
        await sock.sendMessage(inbox, { sticker: buffer });
        await sock.sendMessage(inbox, { text: caption1 });
        await sock.sendMessage(m.chat, { sticker: buffer }, { quoted: m });
      }
      await sock.sendMessage(m.chat, { react: { text: "✔️", key: m.key } });
    } catch (e) {
      console.log("vv3 error", e);
      const toNum2 = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
      const botNum = toNum2(sock.user?.id);
      const err = await translateText(`Error: ${e.message}`, botNum).catch(() => `Error: ${e.message}`);
      await sock.sendMessage(m.chat, { text: err }, { quoted: m });
    }
  }
};
