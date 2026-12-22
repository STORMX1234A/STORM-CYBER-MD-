'use strict'
import fetch from 'node-fetch';
import { translateText } from '../lib/translate.js';
import config from '../config.js';

export default {
  name: "gdrive2",
  aliases: ["gdrive2storm", "gd2", "googledrive2"],
  description: "Download google drive file v2 - owner only",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const toNum = (jid) => {
      if (!jid) return '';
      return String(jid).split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const sender = toNum(m.sender || m.key?.participant || m.key?.remoteJid);
    const react = async (emoji) => {
      try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {}
    };
    const footer = `> ${toSC("powered by storm x")}`;

    // owner only
    const owners = config.owner || config.owners || config.ownerNumber || config.ownerNumbers || [];
    const ownerList = Array.isArray(owners) ? owners : [owners];
    const ownerNums = ownerList.map(o => toNum(typeof o === 'object' ? (o.number || o.id || o.jid) : o)).filter(Boolean);
    const botNum = toNum(sock.user?.id);
    if (ownerNums.length > 0 && !ownerNums.includes(sender) && sender !== botNum) {
      await react("🚫");
      await sock.sendMessage(chatId, { text: `${toSC("this command is for owner only")}\n${footer}` }, { quoted: m });
      return;
    }

    try {
      const t = async (txt) => { try { return await translateText(txt, botNum); } catch { return txt; } };
      const url = args[0] || (m.quoted?.text || '');
      if (!url || !url.includes('drive.google.com')) {
        await react("❌");
        await sock.sendMessage(chatId, { text: `${toSC("send google drive link")}\n${toSC("example: .gdrive2 https://drive.google.com/file/d/xxx/view")}\n${footer}` }, { quoted: m });
        return;
      }

      await react("📥");

      let fileId = '';
      const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
      if (match) fileId = match[1];
      if (!fileId) throw new Error("invalid drive link");

      let fileUrl = '', fileName = '', fileSize = '';
      const apis = [
        `https://api.ryzumi.vip/api/downloader/gdrive?url=${encodeURIComponent(url)}`,
        `https://api.dorratz.com/gdrive?url=${encodeURIComponent(url)}`
      ];
      for (const api of apis) {
        try {
          const r = await fetch(api);
          const d = await r.json();
          const res = d?.result || d?.data || d;
          fileUrl = res?.download || res?.url || res?.link || d?.url || '';
          fileName = res?.filename || res?.name || '';
          fileSize = res?.size || '';
          if (fileUrl) break;
        } catch {}
      }
      if (!fileUrl) fileUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
      if (!fileUrl) throw new Error("could not download");

      const f = await fetch(fileUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const buf = Buffer.from(await f.arrayBuffer());
      if (!buf || buf.length === 0) throw new Error("empty file");

      const name = (fileName || `gdrive_${fileId}`).replace(/[^a-zA-Z0-9._-]/g, '_');
      const isVideo = /\.(mp4|mkv|mov|webm)$/i.test(name);
      const isImage = /\.(jpg|jpeg|png|webp)$/i.test(name);

      if (isVideo) {
        await sock.sendMessage(chatId, { video: buf, mimetype: 'video/mp4', fileName: name, caption: `${toSC(name)}\n${fileSize ? toSC("size: " + fileSize) + '\n' : ''}${footer}` }, { quoted: m });
      } else if (isImage) {
        await sock.sendMessage(chatId, { image: buf, caption: `${toSC(name)}\n${footer}` }, { quoted: m });
      } else {
        await sock.sendMessage(chatId, { document: buf, mimetype: 'application/octet-stream', fileName: name, caption: `${toSC(name)}\n${footer}` }, { quoted: m });
      }
      await react("✔️");

    } catch (e) {
      console.log('[gdrive2]', e.message);
      await react("❌");
      const err = await translateText(`Error: ${e.message}`, botNum).catch(() => `Error: ${e.message}`);
      await sock.sendMessage(chatId, { text: `${toSC("failed to download gdrive")}\n${err}\n${footer}` }, { quoted: m });
    }
  }
};
