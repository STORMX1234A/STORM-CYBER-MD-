'use strict'
import { exec } from 'child_process'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "battery",
  description: "Check battery",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await sock.sendMessage(chatId, { react: { text: "🔋", key: m.key } }).catch(()=>{});
      let level = null;
      let status = toSC("charging");
      let temp = null;
      try {
        const out = await new Promise((res) => {
          exec('termux-battery-status', (err, stdout) => {
            if(err) return res(null);
            try { res(JSON.parse(stdout)); } catch { res(null); }
          });
        });
        if(out){ level = out.percentage; status = out.status?.toLowerCase() || status; temp = out.temperature; }
      } catch {}
      if(level === null){
        const uptimeSec = Math.floor(process.uptime());
        const upH = Math.floor(uptimeSec / 3600);
        const upM = Math.floor((uptimeSec % 3600) / 60);
        const txt =
          `🔋 ${toSC("battery")}\n\n` +
          `${toSC("status")}: ${toSC("not available on server")}\n` +
          `${toSC("uptime")}: ${upH}ʜ ${upM}ᴍ\n\n` +
          `${footer}`;
        return await sock.sendMessage(chatId, { text: txt }, { quoted: m });
      }
      let bar = "";
      if(level >= 80) bar = "▰▰▰▰▰▰▰▰▱▱ 80%";
      else if(level >= 50) bar = "▰▰▰▰▰▱▱▱▱▱ 50%";
      else if(level >= 20) bar = "▰▰▱▱▱▱▱▱▱▱ 20%";
      else bar = "▰▱▱▱▱▱▱▱▱▱ 10%";
      const txt =
        `🔋 ${toSC("battery")}\n\n` +
        `${toSC("level")}: ${level}%\n` +
        `${bar}\n` +
        `${toSC("status")}: ${toSC(status)}\n` +
        (temp ? `${toSC("temp")}: ${temp}°ᴄ\n` : "") +
        `\n${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
    } catch(e){
      console.log('[battery]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("battery failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
