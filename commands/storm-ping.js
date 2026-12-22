'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default { name: "storm-ping", description: "Storm ping", execute: async (sock,m,args)=>{ const chatId=m.chat||m.key?.remoteJid; const start=Date.now(); await sock.sendMessage(chatId,{text:`*${toSC("storm ping")}* ⚡\n\n${Date.now()-start}ms - ${toSC("online")}`},{quoted:m}) } };
