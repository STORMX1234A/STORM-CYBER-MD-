'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "rate",
  description: "Rate something",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await sock.sendMessage(chatId, { react: { text: "⭐", key: m.key } }).catch(()=>{});
      const target = args.join(" ") || toSC("you");
      const pct = Math.floor(Math.random() * 101);
      let bar = "";
      let label = "";
      if(pct >= 90){ bar = "▰▰▰▰▰▰▰▰▰▱ 90%"; label = toSC("legend"); }
      else if(pct >= 70){ bar = "▰▰▰▰▰▰▰▱▱▱ 70%"; label = toSC("fire"); }
      else if(pct >= 50){ bar = "▰▰▰▰▰▱▱▱▱▱ 50%"; label = toSC("mid"); }
      else if(pct >= 30){ bar = "▰▰▰▱▱▱▱▱▱▱ 30%"; label = toSC("low"); }
      else { bar = "▰▱▱▱▱▱▱▱▱▱ 10%"; label = toSC("trash"); }
      const txt =
        `⭐ ${toSC("rate")}\n\n` +
        `${toSC("target")}: ${target}\n` +
        `${toSC("score")}: ${pct}%\n` +
        `${bar}\n` +
        `${toSC("verdict")}: ${label}\n\n` +
        `${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e){
      console.log('[rate]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("rate failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
