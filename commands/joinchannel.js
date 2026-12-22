'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function baseNum(jid){ return String(jid||'').split('@')[0].split(':')[0].replace(/[^0-9]/g,''); }
export default {
  name: "joinchannel",
  description: "Owner only - multi-device bot joins channel",
  aliases: ["joinch", "followchannel", "joinnewsletter"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      // MULTI-DEVICE OWNER CHECK:
      // 1. fromMe = you sent from bot's own account (paired phone) = owner
      // 2. sender == bot number = owner
      // 3. sender in OWNER_NUMBERS = owner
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
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("usage")}: .joinchannel <link>\n${toSC("example")}: .joinchannel https://whatsapp.com/channel/0029Va...\n${footer}` }, { quoted: m });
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
        await sock.newsletterFollow(jid);
        await react('✅');
        await sock.sendMessage(chatId, { text: `✅ ${toSC("joined channel")}\n\n📢 ${toSC("channel")}: ${channelId}\n${footer}` }, { quoted: m });
      } catch(e){
        console.log('[joinchannel]', e.message);
        await react('❌');
        await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}\n\n⚠️ ${String(e.message||e).slice(0,120)}\n\n${footer}` }, { quoted: m });
      }
    } catch(e){
      console.log('[joinchannel]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}\n${footer}` }, { quoted: m });
    }
  }
};
