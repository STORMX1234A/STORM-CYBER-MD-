function toSC(s){
 const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
 return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('');
}
export default{
name:"alive",
aliases:["bot"],
execute: async(sock,m,args)=>{
 try{
  const chatId = m.key.remoteJid
  let text = `🤖 ${toSC("I am alive")}

✨ ${toSC("I am here and ready to chat with you.")}

🔥 ${toSC("I am online and working perfectly.")}

💬 ${toSC("You can talk to me anytime, I will reply fast.")}`
  let img = "https://files.catbox.moe/pznw3z.jpg"
  let jid = "120363414065055650@newsletter"
  await sock.sendMessage(chatId,{
    image:{url:img},
    caption:text,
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
