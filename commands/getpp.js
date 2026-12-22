'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "getpp",
  description: "Get profile picture - reply or tag a user",
  aliases: ["pp", "getpfp", "pfp", "profilepic", "avatar"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      let targetJid = null;
      let targetName = 'User';
      // 1. Tagged user
      const mentioned = m.message?.extendedTextMessage?.contextInfo?.mentionedJid || m.quoted?.contextInfo?.mentionedJid || [];
      if(mentioned && mentioned.length > 0) targetJid = mentioned[0];
      // 2. Replied message
      else if(m.quoted?.sender || m.message?.extendedTextMessage?.contextInfo?.participant){
        targetJid = m.quoted?.sender || m.message.extendedTextMessage.contextInfo.participant;
      }
      // 3. If in group and arg is number
      else if(args[0] && /^\d+$/.test(args[0])){
        let num = args[0].replace(/[^0-9]/g,'');
        if(num.startsWith('0')) num = '256' + num.slice(1);
        if(!num.includes('@')) targetJid = num + '@s.whatsapp.net';
      }
      // 4. Default = yourself
      if(!targetJid) targetJid = m.sender || m.key?.participant || m.key?.remoteJid;
      // Name
      try {
        const contact = await sock.getContactById?.(targetJid);
        if(contact?.notify) targetName = contact.notify;
        else if(contact?.name) targetName = contact.name;
      } catch(_){}
      // Fallback: use number
      if(targetName === 'User') targetName = '+' + targetJid.split('@')[0];
      await react('🖼️');
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("getting pp for")} ${targetName}...` }, { quoted: m });
      let ppUrl = null;
      try {
        ppUrl = await sock.profilePictureUrl(targetJid, 'image');
      } catch(e){
        // No PP or private
        ppUrl = null;
      }
      if(!ppUrl){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${targetName} ${toSC("has no profile picture or it is private")}\n${footer}` }, { quoted: m });
      }
      await sock.sendMessage(chatId, { image: { url: ppUrl }, caption: `🖼️ ${toSC("profile picture of")} ${targetName}\n📱 ${'+' + targetJid.split('@')[0]}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[getpp]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
