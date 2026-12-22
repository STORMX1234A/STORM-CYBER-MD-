'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "neko2",
  description: "Random neko image v2",
  aliases: ["neko2", "neko-v2", "catgirl2"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      await react('🐱');
      // Try nekos.best first, fallback to waifu.pics
      let img = null;
      try {
        const r = await fetch('https://nekos.best/api/v2/neko');
        const j = await r.json();
        img = j?.results?.[0]?.url;
      } catch(_){}
      if(!img){
        const r2 = await fetch('https://api.waifu.pics/sfw/neko');
        const j2 = await r2.json();
        img = j2?.url;
      }
      if(!img) throw new Error('no image');
      await sock.sendMessage(chatId, { image: { url: img }, caption: `🐱 ${toSC("neko")}\n\n${footer}` }, { quoted: m });
    } catch(e){
      console.log('[neko2]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
