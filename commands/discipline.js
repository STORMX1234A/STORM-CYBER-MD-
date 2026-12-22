'use strict'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
export default {
  name: "discipline",
  description: "discipline",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    try {
      const list = ["DISCIPLINE = FREEDOM. Discipline is doing what you hate to do, but doing it like you love it. That is how winners are made.", "Motivation gets you started. Discipline keeps you going."];
      const pick = list[Math.floor(Math.random()*list.length)];
      // special handling for hex/md5 etc with args
      if("discipline"==="hex2text" && args.length) {
        try { const r = Buffer.from(args.join(' ').replace(/[^0-9a-fA-F]/g,''),'hex').toString(); await sock.sendMessage(chatId, { text: `🔤 *${toSC('hex2text')}*\n\nResult: ${r}\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ` }, { quoted: m }); return; } catch(e) {}
      }
      await sock.sendMessage(chatId, { text: `✨ *DISCIPLINE*\n\n${pick}\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ` }, { quoted: m });
    } catch(e) {
      await sock.sendMessage(chatId, { text: `✨ *DISCIPLINE*\n\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ` }, { quoted: m });
    }
  }
};
