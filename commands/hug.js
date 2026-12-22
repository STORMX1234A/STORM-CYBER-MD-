'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "hug",
  description: "Hug",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const target = m.mentionedJid?.[0] || null;
    const senderName = sender.split('@')[0];
    const targetName = target ? target.split('@')[0] : null;
    const backup = [
      'https://files.catbox.moe/emmav5.mp4',
      'https://files.catbox.moe/43sa1r.mp4',
      'https://files.catbox.moe/bc4lza.mp4',
      'https://files.catbox.moe/jiruow.mp4'
    ];
    const caption = target
      ? `*${toSC("hug")}* 🤗\n\n@${senderName} ${toSC("hugged")} @${targetName}`
      : `*${toSC("hug")}* 🤗\n\n@${senderName} ${toSC("sent a hug")}`;
    const mentions = target ? [sender, target] : [sender];
    let gifUrl = null;
    // 1. try live sources - new gifs every time
    const sources = [
      'https://api.waifu.pics/sfw/hug',
      'https://api.nekos.fun/v1/hug',
      'https://nekos.life/api/v2/img/hug'
    ];
    for (const url of sources) {
      try {
        const r = await fetch(url);
        const j = await r.json();
        const u = j.url || j.image || j.result || null;
        if (u) { gifUrl = u; break; }
      } catch(e) {}
    }
    // 2. backup - your links only if live fails
    if (!gifUrl) gifUrl = backup[Math.floor(Math.random() * backup.length)];
    try {
      await sock.sendMessage(chatId, { video: { url: gifUrl }, gifPlayback: true, caption, mentions }, { quoted: m });
    } catch(e) {
      // 3. last backup - try another one of yours
      try {
        const b2 = backup[Math.floor(Math.random() * backup.length)];
        await sock.sendMessage(chatId, { video: { url: b2 }, gifPlayback: true, caption, mentions }, { quoted: m });
      } catch(e2) {
        await sock.sendMessage(chatId, { text: caption, mentions }, { quoted: m });
      }
    }
  }
};
