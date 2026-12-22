'use strict'
import fetch from 'node-fetch';
import { translateText } from '../lib/translate.js';
import config from '../config.js';

export default {
  name: "soundcloud2",
  aliases: ["soundcloud2storm", "sc2", "scdl2"],
  description: "Download soundcloud song v2 - owner only",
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
      if (!url || !url.includes('soundcloud.com')) {
        await react("❌");
        await sock.sendMessage(chatId, { text: `${toSC("send soundcloud link")}\n${toSC("example: .soundcloud2 https://soundcloud.com/artist/song")}\n${footer}` }, { quoted: m });
        return;
      }

      await react("🎵");

      let audioUrl = '', title = '', author = '', thumb = '';
      const apis = [
        `https://api.ryzumi.vip/api/downloader/soundcloud?url=${encodeURIComponent(url)}`,
        `https://api.dorratz.com/soundcloud?url=${encodeURIComponent(url)}`
      ];
      for (const api of apis) {
        try {
          const r = await fetch(api);
          const d = await r.json();
          const res = d?.result || d?.data || d;
          audioUrl = res?.download || res?.url || res?.audio || res?.link || d?.url || '';
          title = res?.title || res?.name || '';
          author = res?.author || res?.artist || res?.username || '';
          thumb = res?.thumbnail || res?.image || '';
          if (audioUrl) break;
        } catch {}
      }
      if (!audioUrl) throw new Error("could not download");

      const a = await fetch(audioUrl);
      const buf = Buffer.from(await a.arrayBuffer());
      if (!buf || buf.length === 0) throw new Error("empty audio");

      const name = (title || 'soundcloud').replace(/[^a-zA-Z0-9._-]/g, '_');
      await sock.sendMessage(chatId, { audio: buf, mimetype: 'audio/mpeg', fileName: `${name}.mp3`, caption: `${title ? toSC(title) + '\n' : ''}${author ? toSC("by: " + author) + '\n' : ''}${footer}` }, { quoted: m });
      await react("✔️");

    } catch (e) {
      console.log('[soundcloud2]', e.message);
      await react("❌");
      const err = await translateText(`Error: ${e.message}`, botNum).catch(() => `Error: ${e.message}`);
      await sock.sendMessage(chatId, { text: `${toSC("failed to download soundcloud")}\n${err}\n${footer}` }, { quoted: m });
    }
  }
};
