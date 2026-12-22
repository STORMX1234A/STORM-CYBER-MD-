'use strict'

// ============================================
// STORM CYBER MD - SPEED COMMAND
// DEVELOPED BY STORM X
// ============================================

function fancy(t){
  const map={
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ',
    A:'ᴀ',B:'ʙ',C:'ᴄ',D:'ᴅ',E:'ᴇ',F:'ғ',G:'ɢ',H:'ʜ',I:'ɪ',J:'ᴊ',K:'ᴋ',L:'ʟ',M:'ᴍ',N:'ɴ',O:'ᴏ',P:'ᴘ',Q:'ǫ',R:'ʀ',S:'ꜱ',T:'ᴛ',U:'ᴜ',V:'ᴠ',W:'ᴡ',X:'x',Y:'ʏ',Z:'ᴢ',
    '0':'0','1':'1','2':'2','3':'3','4':'4','5':'5','6':'6','7':'7','8':'8','9':'9'
  };
  return String(t).split('').map(c=>map[c]||c).join('');
}

export default {
  name: 'speed',
  aliases: ['sp'],
  category: 'general',

  execute: async (sock, m, args, ctx = {}) => {
    const chatId = m.chat || m.key?.remoteJid
    const quoted = m.key ? m : undefined

    try {
      // react
      try {
        await sock.sendMessage(chatId, { react: { text: "⚡", key: m.key } })
      } catch {}

      let start = Date.now();
      let s = 0; for(let i=0;i<200000;i++) s+=Math.random();
      let ms = Date.now() - start;

      let status = ms < 300 ? 'SUPER FAST' : ms < 800 ? 'FAST' : ms < 1500 ? 'NORMAL' : 'SLOW'

      let txt = `*${fancy('STORM CYBER SPEED')}* ⚡🥀\n\n`;
      txt += `*◈⚡${fancy('SPEED')}:* ${ms} ${fancy('MS')}\n`;
      txt += `*◈⚡${fancy('STATUS')}:* ${fancy(status)}\n\n`;
      txt += `${fancy('THANX FOR USING OUR BOT')}\n`;
      txt += `> ${fancy('POWERED by storm x')}`;

      await sock.sendMessage(chatId, { text: txt }, { quoted });

    } catch(e){
      console.log('[SPEED ERROR]', e?.message || e);
    }
  }
}
