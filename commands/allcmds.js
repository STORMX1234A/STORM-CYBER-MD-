'use strict'
import fs from 'fs';
import path from 'path';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function cleanNum(jid){ if(!jid) return ''; return String(jid).split('@')[0].split(':')[0].replace(/[^0-9]/g,''); }
export default {
  name: "allcmds",
  description: "Check ALL commands of WHOLE BOT + all subbots",
  aliases: ["allcommands", "cmds", "cmdlist", "checkcmds", "cmdstatus", "botstatus"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("checking whole bot")}...` }, { quoted: m });
      // WHOLE BOT: scan ./commands once - these commands are shared by main + all subbots
      const dir = './commands';
      const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
      let working = [];
      let warning = [];
      let broken = [];
      for(const file of files){
        const full = path.resolve(dir, file);
        try {
          const mod = await import(`file://${full}?t=${Date.now()}-${Math.random()}`);
          const cmd = mod.default || mod;
          if(!cmd || typeof cmd.execute !== 'function'){ broken.push({ name: cmd?.name || file, reason: 'no execute() function' }); continue; }
          if(!cmd.name){ broken.push({ name: file, reason: 'no name' }); continue; }
          const code = fs.readFileSync(full, 'utf8');
          const warns = [];
          if(!cmd.description) warns.push('no description');
          if(!cmd.aliases) warns.push('no aliases');
          if(code.includes('256XXXXXXXXX') || code.includes('YOUR_NUMBER') || code.includes('PUT YOUR')) warns.push('has placeholder - edit needed');
          if(code.includes('process.env.') && !code.includes('||')) warns.push('uses env - may fail if env missing');
          if(warns.length) warning.push({ name: cmd.name, warns: warns.join(', ') });
          else working.push({ name: cmd.name });
        } catch(e){
          broken.push({ name: file, reason: String(e.message||e).split('\n')[0].slice(0,120) });
        }
      }
      // WHOLE BOT: count ALL subbots connected to this bot
      let subbotCount = 0;
      let subbotList = [];
      const allSubbots = global.subbots || global.subbotSockets || global.activeSubbots || null;
      if(allSubbots){
        if(allSubbots instanceof Map){ subbotList = [...allSubbots.keys()].map(k=>cleanNum(k)); }
        else if(Array.isArray(allSubbots)){ subbotList = allSubbots.map(s=>cleanNum(s?.user?.id || s)); }
        else if(typeof allSubbots === 'object'){ subbotList = Object.keys(allSubbots).map(k=>cleanNum(k)); }
        subbotCount = subbotList.length;
      } else {
        // Fallback: count session folders
        for(const d of ['./subbots', './sessions/subbots', './auth/subbots', './subbot_sessions', './sessions']){
          try { if(fs.existsSync(d)){ const list = fs.readdirSync(d).filter(x => !x.startsWith('.')); if(list.length) { subbotCount = list.length; subbotList = list; break; } } } catch(_){}
        }
      }
      const mainNum = cleanNum(global.mainBotNum || sock.user?.id || '');
      const total = working.length + warning.length + broken.length;
      const health = broken.length === 0 ? '🟢' : broken.length <= 2 ? '🟡' : '🔴';
      let text = `${toSC("whole bot report")}\n\n`;
      text += `🤖 ${toSC("main bot")}: +${mainNum}\n`;
      text += `👥 ${toSC("total subbots")}: ${subbotCount}\n`;
      if(subbotList.length && subbotList.length <= 10) text += `📱 ${toSC("subbots")}: ${subbotList.map(n=>`+${n}`).join(', ')}\n`;
      text += `\n${health} ${toSC("total commands")}: ${total}\n`;
      text += `✅ ${toSC("running perfectly")}: ${working.length}\n`;
      text += `⚠️ ${toSC("may show errors")}: ${warning.length}\n`;
      text += `❌ ${toSC("not working")}: ${broken.length}\n\n`;
      if(working.length){ text += `✅ ${toSC("working")} (${working.length}):\n` + working.map(c=>`• .${c.name}`).join('\n') + '\n\n'; }
      if(warning.length){ text += `⚠️ ${toSC("may show errors")} (${warning.length}):\n` + warning.map(c=>`• .${c.name} — ${c.warns}`).join('\n') + '\n\n'; }
      if(broken.length){ text += `❌ ${toSC("not working")} (${broken.length}):\n` + broken.map(c=>`• .${c.name} — ${c.reason}`).join('\n') + '\n\n'; }
      if(broken.length) text += `💡 ${toSC("fix")}: ${toSC("check terminal for")} ${broken.map(b=>b.name).join(', ')}\n`;
      text += footer;
      await sock.sendMessage(chatId, { text }, { quoted: m });
    } catch(e){
      console.log('[allcmds whole]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}: ${String(e.message||e).slice(0,150)}\n${footer}` }, { quoted: m });
    }
  }
};
