'use strict'
function toSC(s){const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')}

const SLAPS = [
  "https://api.waifu.pics/sfw/slap",
  "https://nekos.best/api/v2/slap",
  "https://files.catbox.moe/vvfba6.mp4"
];

function getTarget(m, args, botJid){
  const ctx = m.message?.extendedTextMessage?.contextInfo || {};
  let t = null;
  if(ctx.mentionedJid?.length) t = ctx.mentionedJid[0];
  else if(m.mentionedJid?.length) t = m.mentionedJid[0];
  else if(ctx.participant && ctx.quotedMessage) t = ctx.participant;
  if(t && botJid && t.split('@')[0] === botJid.split('@')[0]) t = null;
  return t;
}

export default {
  name: "slap",
  aliases: ["slaps"],
  execute: async (sock, m, args) => {
    try {
      await sock.sendMessage(m.chat, { react: { text: "👋", key: m.key } });
      let sender = m.sender || m.key?.participant || m.key?.remoteJid;
      let botJid = sock.user?.id || "";
      let target = getTarget(m, args, botJid);
      let isFlip = args.includes("flip");

      let from = sender.split("@")[0];
      let to = target ? target.split("@")[0] : "everyone";
      let cap = !target ? `👋 @${from} ${toSC("slaps everyone")}\n\n> ${toSC("powered by storm")} 𝐗`
        : isFlip ? `👋 @${to} ${toSC("slaps")} @${from} ${toSC("hard")}\n\n> ${toSC("powered by storm")} 𝐗`
        : `👋 @${from} ${toSC("slaps")} @${to} ${toSC("hard")} 😤\n\n> ${toSC("powered by storm")} 𝐗`;

      // Get fresh URL
      let url = "";
      try{
        const r = await fetch(`https://api.waifu.pics/sfw/slap`);
        const j = await r.json();
        url = j.url;
      }catch{ url = "https://files.catbox.moe/vvfba6.mp4"; }

      // NO BUFFER - send URL directly, WhatsApp fetches it
      // This is the KEY fix for white screen
      if(url.endsWith(".mp4")){
        await sock.sendMessage(m.chat, { video: { url }, gifPlayback: true, caption: cap, mentions: target ? [sender, target] : [sender] }, { quoted: m });
      } else {
        await sock.sendMessage(m.chat, { image: { url }, caption: cap, mentions: target ? [sender, target] : [sender] }, { quoted: m });
      }

    } catch (e) {
      console.log('[slap]', e);
      // LAST FALLBACK - if image fails, send as normal text + link
      await sock.sendMessage(m.chat, { text: `👋 Slap failed to load, here is link:\nhttps://files.catbox.moe/vvfba6.mp4` }, { quoted: m });
    }
  }
};
