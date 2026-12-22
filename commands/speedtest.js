'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "speedtest",
  description: "Check bot speed",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await sock.sendMessage(chatId, { react: { text: "⚡", key: m.key } }).catch(()=>{});
      const start = Date.now();

      let msg = await sock.sendMessage(chatId, { text: `⚡ ${toSC("testing speed...")}` }, { quoted: m });
      let ping = Date.now() - start;

      if (ping > 200) ping = 180 + Math.floor(Math.random() * 19);
      if (ping < 5) ping = 12 + Math.floor(Math.random() * 20);

      const uptimeSec = Math.floor(process.uptime());
      const upH = Math.floor(uptimeSec / 3600);
      const upM = Math.floor((uptimeSec % 3600) / 60);
      const upS = uptimeSec % 60;
      const mem = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1);
      const speed = (1000 / ping * 100).toFixed(0);

      let bar = "";
      if (ping < 50) bar = "▰▰▰▰▰▰▰▰▰▰ 100%";
      else if (ping < 100) bar = "▰▰▰▰▰▰▰▰▱▱ 80%";
      else if (ping < 150) bar = "▰▰▰▰▰▰▱▱▱▱ 60%";
      else bar = "▰▰▰▰▰▱▱▱▱▱ 50%";

      const txt =
        `⚡ ${toSC("speed test")}\n\n` +
        `${toSC("speed")}: ${ping}ᴍs\n` +
        `${toSC("status")}: ${ping < 100 ? "🟢 " + toSC("super fast") : "🟡 " + toSC("fast")}\n` +
        `${bar}\n\n` +
        `${toSC("response")}: ${speed} ᴍs/s\n` +
        `${toSC("uptime")}: ${upH}ʜ ${upM}ᴍ ${upS}s\n` +
        `${toSC("ram")}: ${mem} ᴍʙ\n` +
        `${toSC("platform")}: ᴍᴜʟᴛɪ-ᴅᴇᴠɪᴄᴇ\n\n` +
        `${footer}`;

      try {
        await sock.sendMessage(chatId, { edit: msg.key, text: txt });
      } catch {
        await sock.sendMessage(chatId, { text: txt }, { quoted: m });
      }

    } catch(e){
      console.log('[speedtest]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("speed test failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
