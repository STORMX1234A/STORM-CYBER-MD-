'use strict'
import os from 'os';
import fs from 'fs';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function fmtBytes(b){ if(!b) return '0 B'; const u=['B','KB','MB','GB','TB']; const i=Math.floor(Math.log(b)/Math.log(1024)); return (b/Math.pow(1024,i)).toFixed(2)+' '+u[i]; }
function fmtUptime(s){ const d=Math.floor(s/86400), h=Math.floor(s%86400/3600), mi=Math.floor(s%3600/60), se=Math.floor(s%60); return `${d}d ${h}h ${mi}m ${se}s`; }
// Detect WhatsApp client from message ID / key - this is what WhatsApp actually sends
function detectWAPlatform(m){
  const id = m.key?.id || '';
  const participant = m.key?.participant || m.key?.remoteJid || '';
  // Baileys / WA patterns
  if(id.startsWith('3EB0')) return '📱 Android';
  if(id.startsWith('3E') && id.length > 20) return '📱 Android / iOS';
  if(m.key?.fromMe) return '📱 Bot Device (Multi-Device)';
  // Fallback: check device in message object if present
  if(m.device) return `📱 ${m.device}`;
  if(participant.includes('s.whatsapp.net')) return '📱 Phone (Android / iOS)';
  return '❓ Unknown - WhatsApp hides it';
}
function getDisk(){
  try {
    const s = fs.statfsSync('/');
    return { total: s.blocks * s.bsize, free: s.bfree * s.bsize, used: (s.blocks - s.bfree) * s.bsize };
  } catch(_){ return null; }
}
export default {
  name: "platform",
  description: "Check user WhatsApp platform + linked devices + bot host specs",
  aliases: ["device", "devices", "phoneinfo", "sysinfo2", "linked"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      await react('📱');
      // TARGET USER - reply or tag or self
      const quoted = m.quoted || m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || m.mentionedJid?.[0];
      const targetJid = mentioned || m.key?.participant || m.key?.remoteJid;
      const targetNum = String(targetJid||'').split('@')[0].split(':')[0];
      const targetPlatform = detectWAPlatform(m);
      // LINKED DEVICES - try MD query (real WhatsApp companion list)
      let linkedText = '❓ Cannot fetch - WhatsApp restricts this';
      let linkedCount = '❓';
      try {
        const res = await sock.query({ tag: 'iq', attrs: { xmlns: 'md', type: 'get', to: 's.whatsapp.net' }, content: [{ tag: 'list', attrs: {} }] });
        // res structure varies by Baileys version
        const list = res?.content?.[0]?.content || res?.content || [];
        if(Array.isArray(list) && list.length){
          linkedCount = String(list.length);
          linkedText = list.map((d,i)=>{
            const name = d?.attrs?.name || d?.attrs?.platform || 'Device';
            const plat = d?.attrs?.platform || d?.attrs?.['device-type'] || '';
            return `${i+1}. ${name} ${plat ? `(${plat})` : ''}`;
          }).join('\n');
        } else {
          linkedText = 'Only main device detected (or WhatsApp blocked list)';
          linkedCount = '1 (main)';
        }
      } catch(e){ linkedText = 'WhatsApp blocked linked-device query'; }
      // BOT HOST REAL SPECS - this is 100% real
      const cpus = os.cpus();
      const disk = getDisk();
      const usedMem = os.totalmem() - os.freemem();
      const text = `📱 ${toSC("platform check")}\n\n` +
        `👤 ${toSC("user")}: @${targetNum}\n` +
        `📱 ${toSC("whatsapp")}: ${targetPlatform}\n` +
        `🔗 ${toSC("linked devices")}: ${linkedCount}\n${linkedText}\n\n` +
        `────────────────\n` +
        `🤖 ${toSC("bot host - real specs")}\n` +
        `⚙️ ${toSC("cpu")}: ${cpus[0]?.model || 'Unknown'}\n` +
        `🧩 ${toSC("cores")}: ${cpus.length}\n` +
        `💾 ${toSC("ram")}: ${fmtBytes(usedMem)} / ${fmtBytes(os.totalmem())}\n` +
        `🆓 ${toSC("free ram")}: ${fmtBytes(os.freemem())}\n` +
        (disk ? `💽 ${toSC("rom / disk")}: ${fmtBytes(disk.used)} / ${fmtBytes(disk.total)} | ${toSC("free")}: ${fmtBytes(disk.free)}\n` : '') +
        `🖥️ ${toSC("os")}: ${os.platform()} ${os.arch()} ${os.release()}\n` +
        `⏰ ${toSC("uptime")}: ${fmtUptime(process.uptime())}\n\n` +
        `⚠️ ${toSC("note")}: ${toSC("whatsapp does not send user phone ram/rom/screen/cpu - any bot claiming that is faking")}\n\n` +
        `${footer}`;
      await sock.sendMessage(chatId, { text, mentions: [targetJid] }, { quoted: m });
    } catch(e){
      console.log('[platform]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
