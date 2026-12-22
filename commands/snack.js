'use strict'
import fetch from 'node-fetch';
import { translateText } from '../lib/translate.js';
import config from '../config.js';

export default {
  name: "snack",
  aliases: ["snackstorm", "snackvideo", "snackdl"],
  description: "Download snack video - owner only",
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
      if (!url || (!url.includes('snackvideo') && !url.includes('sck.io') && !url.includes('snack'))) {
        await react("❌");
        await sock.sendMessage(chatId, { text: `${toSC("send snack video link")}\n${toSC("example: .snack https://sck.io/xxx")}\n${footer}` }, { quoted: m });
        return;
      }

      await react("📥");

      let videoUrl = '', captionText = '', author = '';
      const apis = [
        `https://api.ryzumi.vip/api/downloader/snackvideo?url=${encodeURIComponent(url)}`,
        `https://api.dorratz.com/snackvideo?url=${encodeURIComponent(url)}`
      ];
      for (const api of apis) {
        try {
          const r = await fetch(api);
          const d = await r.json();
          const res = d?.result || d?.data || d;
          const item = Array.isArray(res) ? res[0] : res;
          videoUrl = item?.video || item?.url || item?.download || item?.no_watermark || res?.video || d?.video || '';
          captionText = item?.caption || item?.title || d?.caption || '';
          author = item?.author || item?.username || '';
          if (videoUrl) break;
        } catch {}
      }
      if (!videoUrl) throw new Error("could not download");

      const v = await fetch(videoUrl);
      const buf = Buffer.from(await v.arrayBuffer());
      if (!buf || buf.length === 0) throw new Error("empty video");

      await sock.sendMessage(chatId, { video: buf, mimetype: 'video/mp4', caption: `${author ? toSC("by: " + author) + '\n' : ''}${captionText ? toSC(captionText.slice(0, 200)) + '\n' : ''}${footer}` }, { quoted: m });
      await react("✔️");

    } catch (e) {
      console.log('[snack]', e.message);
      await react("❌");
      const err = await translateText(`Error: ${e.message}`, botNum).catch(() => `Error: ${e.message}`);
      await sock.sendMessage(chatId, { text: `${toSC("failed to download snack video")}\n${err}\n${footer}` }, { quoted: m });
    }
  }
};
