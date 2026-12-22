'use strict'
import { RULES } from '../rules.js';
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default { name: "gpt", description: "Gpt", execute: async (sock,m,args)=>{ const chatId=m.chat||m.key?.remoteJid; if(!args.length) return sock.sendMessage(chatId,{text:`${toSC("ask something")} .gpt hello`},{quoted:m}); await sock.sendMessage(chatId,{text:`*${toSC("gpt")}*\n\n${toSC("you asked")}: ${args.join(" ")}\n${toSC("use .ai / .chatgpt for full answer")}`},{quoted:m}) } };
