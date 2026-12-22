'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function code(e){
  return [...e].map(c => 'u' + c.codePointAt(0).toString(16)).join('-');
}
export default {
  name: "emojimix2",
  description: "Mix 2 emojis v2",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const raw = args.join(" ").replace(/\+/g, " ").trim();
      const emojis = [...raw].filter(c => /\p{Extended_Pictographic}/u.test(c));
      const unique = [...new Set(emojis)];
      if(unique.length < 2){
        return await sock.sendMessage(chatId, { text: `${toSC("usage")}: .emojimix2 😂 🥺\n${toSC("example")}: .emojimix2 😂 + 🥺\n${footer}` }, { quoted: m });
      }
      const [e1, e2] = unique;
      const c1 = code(e1);
      const c2 = code(e2);
      const dates = ["20241023", "20240416", "20231018"];
      let buf = null;
      let usedUrl = "";
      for(const date of dates){
        const urls = [
          `https://www.gstatic.com/android/keyboard/emojikitchen/${date}/${c1}/${c1}_${c2}.png`,
          `https://www.gstatic.com/android/keyboard/emojikitchen/${date}/${c2}/${c2}_${c1}.png`
        ];
        for(const url of urls){
          try {
            const res = await fetch(url);
            if(res.ok){ buf = Buffer.from(await res.arrayBuffer()); usedUrl = url; break; }
          } catch {}
        }
        if(buf) break;
      }
      if(!buf){
        return await sock.sendMessage(chatId, { text: `${toSC("no mix found for")} ${e1} + ${e2}\n${toSC("try other emojis")}\n${footer}` }, { quoted: m });
      }
      await sock.sendMessage(chatId, { sticker: buf, caption: `${e1} + ${e2}\n${footer}` }, { quoted: m });
    } catch(e){
      console.log('[emojimix2]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("emojimix failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
