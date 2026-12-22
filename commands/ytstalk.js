'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "ytstalk",
  aliases: ["ytstalkstorm", "ytinfo", "ytchannel", "yt"],
  description: "Stalk YouTube channel - owner only",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const toNum = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    const chatId = m.chat || m.key?.remoteJid;
    const sender = toNum(m.sender || m.key?.participant || m.key?.remoteJid);
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;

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
      let input = args.join(' ').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("send youtube channel")}\n${toSC("example: .ytstalk @mrbeast")}\n${toSC("example: .ytstalk mrbeast")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("▶️");

      // clean input - handle / channel id / @handle / url
      input = input.replace('https://www.youtube.com/', '').replace('https://youtube.com/', '').replace('youtube.com/', '').replace('@', '').split('/')[0].split('?')[0].trim();

      let data = null;

      // 1. Try by handle
      try {
        const r = await fetch(`https://yt.lemnoslife.com/channels?handle=@${encodeURIComponent(input)}`);
        const d = await r.json();
        data = d.items?.[0] || null;
      } catch {}

      // 2. Try by channel id UC...
      if (!data && input.startsWith('UC')) {
        try {
          const r = await fetch(`https://yt.lemnoslife.com/channels?id=${encodeURIComponent(input)}`);
          const d = await r.json();
          data = d.items?.[0] || null;
        } catch {}
      }

      // 3. Try search by name
      if (!data) {
        try {
          const r = await fetch(`https://yt.lemnoslife.com/search?part=snippet&type=channel&q=${encodeURIComponent(input)}`);
          const d = await r.json();
          const first = d.items?.[0];
          if (first?.id?.channelId) {
            const r2 = await fetch(`https://yt.lemnoslife.com/channels?id=${first.id.channelId}`);
            const d2 = await r2.json();
            data = d2.items?.[0] || null;
          }
        } catch {}
      }

      if (!data) throw new Error("channel not found");

      const sn = data.snippet || {};
      const st = data.statistics || {};
      const title = sn.title || 'unknown';
      const desc = (sn.description || 'no description').slice(0, 250);
      const subs = Number(st.subscriberCount || 0).toLocaleString();
      const views = Number(st.viewCount || 0).toLocaleString();
      const videos = Number(st.videoCount || 0).toLocaleString();
      const created = sn.publishedAt ? new Date(sn.publishedAt).toLocaleDateString('en-GB') : 'unknown';
      const country = sn.country || 'unknown';
      const handle = sn.customUrl || `@${input}`;
      const channelId = data.id || 'unknown';
      const thumb = sn.thumbnails?.high?.url || sn.thumbnails?.medium?.url || sn.thumbnails?.default?.url || '';

      const text = `${toSC("yt stalk result")}\n\n` +
        `📺 ${toSC("channel")}: ${title}\n` +
        `🆔 ${toSC("handle")}: ${handle}\n` +
        `🔑 ${toSC("channel id")}: ${channelId}\n` +
        `📝 ${toSC("desc")}: ${desc}\n` +
        `👥 ${toSC("subscribers")}: ${subs}\n` +
        `👁️ ${toSC("total views")}: ${views}\n` +
        `🎬 ${toSC("videos")}: ${videos}\n` +
        `📅 ${toSC("created")}: ${created}\n` +
        `🌍 ${toSC("country")}: ${country}\n` +
        `🔗 ${toSC("link")}: https://youtube.com/${handle}\n${footer}`;

      if (thumb) {
        const res = await fetch(thumb);
        const buf = Buffer.from(await res.arrayBuffer());
        await sock.sendMessage(chatId, { image: buf, caption: text }, { quoted: m });
      } else {
        await sock.sendMessage(chatId, { text }, { quoted: m });
      }
      await react("✔️");

    } catch (e) {
      console.log('[ytstalk]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("ytstalk failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
