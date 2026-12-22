'use strict'

export default {
  name: "gay",
  aliases: ["gaystorm", "gaypic"],
  description: "Make gay rainbow effect on pfp",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => {
      try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {}
    };

    try {
      await react("🏳️‍🌈");

      // target: mention > reply > sender
      const mentioned = m.msg?.contextInfo?.mentionedJid?.[0] || m.mentionedJid?.[0];
      const quotedSender = m.msg?.contextInfo?.participant;
      let target = mentioned || quotedSender || m.sender || m.key?.participant || m.key?.remoteJid;

      let ppUrl = '';
      try { ppUrl = await sock.profilePictureUrl(target, 'image'); } catch {}
      if (!ppUrl) ppUrl = 'https://i.ibb.co/6N0Rz3Q/default.jpg';

      const apis = [
        `https://api.ryzumi.vip/api/image/gay?url=${encodeURIComponent(ppUrl)}`,
        `https://some-random-api.com/canvas/overlay/gay?avatar=${encodeURIComponent(ppUrl)}`,
        `https://api.popcat.xyz/gay?image=${encodeURIComponent(ppUrl)}`
      ];

      let buf = null;
      for (const url of apis) {
        try {
          const res = await fetch(url);
          if (!res.ok) continue;
          const b = Buffer.from(await res.arrayBuffer());
          if (b && b.length > 1000) { buf = b; break; }
        } catch {}
      }
      if (!buf) throw new Error("All gay APIs down, try again");

      const percents = [10, 25, 40, 55, 70, 85, 95, 100];
      const pct = percents[Math.floor(Math.random() * percents.length)];

      await sock.sendMessage(chatId, { image: buf, caption: `${toSC(`gay rate: ${pct}%`)}\n${toSC("rainbow activated")}\n> ${toSC("powered by storm")} 𝐗` }, { quoted: m });
      await react("✔️");

    } catch (e) {
      console.log('[gay]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("failed to make gay")}\nError: ${e.message}\n> ${toSC("powered by storm")} 𝐗` }, { quoted: m });
    }
  }
};
