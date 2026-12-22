'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function baseNum(jid){ return String(jid||'').split('@')[0].split(':')[0].replace(/[^0-9]/g,''); }
export default {
  name: "leavechannel",
  description: "Owner only - multi-device bot leaves channel",
  aliases: ["leavech", "unfollowchannel", "leave newsletter", "unfollow"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      // MULTI-DEVICE OWNER CHECK
      const botNum = baseNum(sock.user?.id || '');
      const senderNum = baseNum(m.sender || m.key?.participant || '');
      const OWNERS = (process.env.OWNER_NUMBERS || "").split(',').map(x=>baseNum(x)).filter(Boolean);
      const isOwner = m.key?.fromMe === true || senderNum === botNum || OWNERS.includes(senderNum);
      if(!isOwner){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("owner only")}\n${footer}` }, { quoted: m });
      }
      const input = (args[0] || args.join(' ') || '').trim();
      if(!input){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("usage")}: .leavechannel <link>\n${toSC("example")}: .leavechannel https://whatsapp.com/channel/0029Va...\n${footer}` }, { quoted: m });
      }
      await react('⏳');
      let channelId = input;
      if(input.includes('whatsapp.com/channel/')){
        channelId = input.split('whatsapp.com/channel/')[1].split('/')[0].split('?')[0].split(' ')[0];
      }
      let jid = channelId;
      if(!channelId.includes('@')){
        try {
          const meta = await sock.newsletterMetadata('invite', channelId);
          jid = meta?.id || channelId;
        } catch(e){
          jid = channelId.includes('@newsletter') ? channelId : `${channelId}@newsletter`;
        }
      }
      try {
        await sock.newsletterUnfollow(jid);
        await react('✅');
        await sock.sendMessage(chatId, { text: `✅ ${toSC("left channel")}\n\n📢 ${toSC("channel")}: ${channelId}\n${footer}` }, { quoted: m });
      } catch(e){
        console.log('[leavechannel]', e.message);
        await react('❌');
        await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}\n\n⚠️ ${String(e.message||e).slice(0,120)}\n\n${footer}` }, { quoted: m });
      }
    } catch(e){
      console.log('[leavechannel]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}\n${footer}` }, { quoted: m });
    }
  }
};
