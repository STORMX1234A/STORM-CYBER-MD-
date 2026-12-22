'use strict'
import os from 'os';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function fmtBytes(b){ if(!b) return '0 B'; const u=['B','KB','MB','GB','TB']; const i=Math.floor(Math.log(b)/Math.log(1024)); return (b/Math.pow(1024,i)).toFixed(2)+' '+u[i]; }
function fmtUptime(s){ const d=Math.floor(s/86400), h=Math.floor(s%86400/3600), mi=Math.floor(s%3600/60), se=Math.floor(s%60); return `${d}d ${h}h ${mi}m ${se}s`; }
function cpuPercent(){
  const cpus = os.cpus();
  let idle=0, total=0;
  for(const c of cpus){ for(const k in c.times){ total+=c.times[k]; } idle+=c.times.idle; }
  return ((1 - idle/total)*100).toFixed(1);
}
export default {
  name: "cpu",
  description: "Show CPU / RAM / uptime",
  aliases: ["cpustats", "stats", "sysinfo", "system"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      await react('🖥️');
      const cpus = os.cpus();
      const cpuModel = cpus[0]?.model || 'Unknown';
      const cores = cpus.length;
      const load = os.loadavg();
      const usedMem = os.totalmem() - os.freemem();
      const memPct = ((usedMem/os.totalmem())*100).toFixed(1);
      const procMem = process.memoryUsage();
      const text = `🖥️ ${toSC("cpu / system")}\n\n` +
        `⚙️ ${toSC("model")}: ${cpuModel}\n` +
        `🧩 ${toSC("cores")}: ${cores}\n` +
        `📊 ${toSC("cpu usage")}: ${cpuPercent()}%\n` +
        `📈 ${toSC("load")}: ${load[0].toFixed(2)} / ${load[1].toFixed(2)} / ${load[2].toFixed(2)}\n\n` +
        `💾 ${toSC("ram")}: ${fmtBytes(usedMem)} / ${fmtBytes(os.totalmem())} (${memPct}%)\n` +
        `🤖 ${toSC("bot ram")}: ${fmtBytes(procMem.heapUsed)} / ${fmtBytes(procMem.heapTotal)}\n` +
        `🆓 ${toSC("free")}: ${fmtBytes(os.freemem())}\n\n` +
        `🖥️ ${toSC("platform")}: ${os.platform()} ${os.arch()}\n` +
        `⏰ ${toSC("uptime")}: ${fmtUptime(process.uptime())}\n` +
        `🕐 ${toSC("system uptime")}: ${fmtUptime(os.uptime())}\n\n` +
        `${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
    } catch(e){
      console.log('[cpu]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
