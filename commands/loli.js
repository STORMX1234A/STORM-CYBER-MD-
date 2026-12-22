'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "loli",
  description: "SFW anime pic - 3 fallbacks",
  aliases: ["loli2", "animegirl", "kawaii"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("fetching")}...` }, { quoted: m });
      let url = null;
      // Fallback 1: waifu.pics SFW
      const tries = [
        async () => {
          const r = await fetch('https://api.waifu.pics/sfw/waifu');
          const j = await r.json();
          return j.url;
        },
        async () => {
          const r = await fetch('https://api.waifu.pics/sfw/neko');
          const j = await r.json();
          return j.url;
        },
        async () => {
          const r = await fetch('https://nekos.life/api/v2/img/neko');
          const j = await r.json();
          return j.url;
        },
        async () => {
          const r = await fetch('https://api.waifu.im/search?included_tags=maid&is_nsfw=false');
          const j = await r.json();
          return j.images?.[0]?.url;
        }
      ];
      for(const fn of tries){
        try { const u = await fn(); if(u && u.startsWith('http')){ url = u; break; } } catch(_){}
      }
      if(!url) throw new Error('all APIs down');
      await sock.sendMessage(chatId, { image: { url }, caption: `🌸 ${toSC("loli")} - ${toSC("sfw")}\n\n${footer}` }, { quoted: m });
    } catch(e){
      console.log('[loli]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("api down, try again")}\n${footer}` }, { quoted: m });
    }
  }
};
