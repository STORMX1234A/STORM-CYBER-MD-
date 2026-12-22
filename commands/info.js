function toSC(s){
 const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
 return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('');
}
export default{
name:"info",
aliases:["information"],
execute: async(sock,m,args)=>{
 try{
  const react = "🎗"
  const chatId = m.key.remoteJid
  try{ await sock.sendMessage(chatId,{react:{text:react,key:m.key}}) }catch{}
  let text = `🤖 ${toSC("STORM CYBER MD")}\n\n⚡ ${toSC("THE BOT IS ALIVE AND RUNNING SMOOTHLY.")}\n\n✨ ${toSC("FAST, SMART AND ALWAYS ONLINE 24/7.")}\n\n💬 ${toSC("TYPE MENU TO EXPLORE MORE FEATURES")}\n\n📰 ${toSC("FOLLOW FOR NEWSLETTER UPDATES")}`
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
