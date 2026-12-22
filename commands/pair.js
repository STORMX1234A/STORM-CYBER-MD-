function toSC(s){
 const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
 return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('');
}
export default{
name:"pair",
aliases:["pairing"],
execute: async(sock,m,args)=>{
 try{
  const chatId = m.key.remoteJid
  let text = `**${toSC("HANDLER YOUR OWN SESSIONS")}**\n\n**${toSC("Bot links:")}**\n\`${toSC("Tg:")} https://t.me/Cyber_advanced_md_bot\`\n\`${toSC("Web:")} ----------\``
  let jid = "120363414065055650@newsletter"
  await sock.sendMessage(chatId,{
    text:text,
    contextInfo:{
      isForwarded:true,
      forwardedNewsletterMessageInfo:{
        newsletterJid:jid,
        newsletterName: toSC("storm cyber md"),
        serverMessageId:1
      }
    }
  },{quoted:m})
 }catch(e){ console.log(e) }
}
}
