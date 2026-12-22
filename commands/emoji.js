'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
const DB = {
  happy: "😊", love: "❤️", sad: "😢", angry: "😡", laugh: "😂", cry: "😭", fire: "🔥", cool: "😎",
  star: "⭐", heart: "💖", cat: "🐱", dog: "🐶", lion: "🦁", king: "👑", queen: "👸", money: "� money".replace(" money","💰"),
  food: "🍕", pizza: "🍕", coffee: "☕", music: "🎵", party: "🎉", sleep: "😴", sick: "🤒", shy: "🙈",
  wink: "😉", kiss: "😘", hug: "🤗", clap: "👏", pray: "🙏", ok: "👌", no: "🙅", yes: "👍",
  ghost: "👻", skull: "💀", devil: "😈", angel: "😇", robot: "🤖", alien: "👽", sun: "☀️", moon: "🌙",
  rain: "🌧️", storm: "⛈️", flower: "🌸", rose: "🌹", crown: "👑", diamond: "💎", rocket: "🚀", car: "🚗"
}
export default {
  name: "emoji",
  description: "Search emoji by name or get emoji info",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await sock.sendMessage(chatId, { react: { text: "😊", key: m.key } }).catch(()=>{});
      if(!args[0]){
        const keys = Object.keys(DB);
        const random = keys[Math.floor(Math.random() * keys.length)];
        return await sock.sendMessage(chatId, { text: `${toSC("usage")}: .emoji ${toSC("happy")}\n${toSC("example")}: .emoji ${random} = ${DB[random]}\n${footer}` }, { quoted: m });
      }
      const q = args.join(" ").toLowerCase().trim();
      if(/\p{Extended_Pictographic}/u.test(q)){
        const e = [...q][0];
        const code = [...e].map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase()).join(' ');
        const txt = `😊 ${toSC("emoji info")}\n\n${toSC("emoji")}: ${e}\n${toSC("code")}: ${code}\n\n${footer}`;
        return await sock.sendMessage(chatId, { text: txt }, { quoted: m });
      }
      const found = Object.entries(DB).filter(([k]) => k.includes(q) || q.includes(k));
      if(!found.length){
        return await sock.sendMessage(chatId, { text: `${toSC("no emoji found for")} ${q}\n${toSC("try")}: .emoji happy\n${footer}` }, { quoted: m });
      }
      const list = found.slice(0, 10).map(([k, v]) => `${v} ${k}`).join('\n');
      const txt = `😊 ${toSC("emoji search")}: ${q}\n\n${list}\n\n${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e){
      console.log('[emoji]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("emoji failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
