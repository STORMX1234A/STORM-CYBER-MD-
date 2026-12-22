'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "cuddle",
  description: "Cuddle",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const target = m.mentionedJid?.[0] || null;
    const senderName = sender.split('@')[0];
    const targetName = target ? target.split('@')[0] : null;
    const caption = target
      ? `*${toSC("cuddle")}* 🥰\n\n@${senderName} ${toSC("cuddled")} @${targetName}`
      : `*${toSC("cuddle")}* 🥰\n\n@${senderName} ${toSC("wants a cuddle")}`;
    const mentions = target ? [sender, target] : [sender];
    let gifUrl = null;
    const sources = [
      'https://api.waifu.pics/sfw/cuddle',
      'https://api.nekos.fun/v1/cuddle',
      'https://nekos.life/api/v2/img/cuddle'
    ];
    for (const url of sources) {
      try {
        const r = await fetch(url);
        const j = await r.json();
        const u = j.url || j.image || j.result || null;
        if (u) { gifUrl = u; break; }
      } catch(e) {}
    }
    try {
      if (!gifUrl) throw new Error('no gif');
      await sock.sendMessage(chatId, { video: { url: gifUrl }, gifPlayback: true, caption, mentions }, { quoted: m });
    } catch(e) {
      await sock.sendMessage(chatId, { text: caption, mentions }, { quoted: m });
    }
  }
};
