export default{
name:"check",
execute: async(sock,m,args)=>{
  let url = args[0]?.trim();
  if(!url) return m.reply("ᴜsᴀɢᴇ: .ᴄʜᴇᴄᴋ https://example.com");
  if(!url.startsWith("http")) url = "https://" + url;
  await sock.sendMessage(m.chat,{react:{text:"🔍",key:m.key}}).catch(()=>{});
  try{
    let start = Date.now();
    let res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, redirect: "follow" });
    let ms = Date.now() - start;
    let text = await res.text().catch(()=> "");
    let title = (text.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || "ɴᴏ ᴛɪᴛʟᴇ").trim().slice(0,100);
    let desc = (text.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)/i)?.[1] || "ɴᴏ ᴅᴇsᴄʀɪᴘᴛɪᴏɴ").trim().slice(0,150);
    let isSafe = res.ok ? "✅ sᴀғᴇ" : "⚠️ ᴇʀʀᴏʀ";
    let sizeKB = (Buffer.byteLength(text) / 1024).toFixed(1);

    let reply = `🔍 ʟɪɴᴋ ᴄʜᴇᴄᴋ 🔍\n\n🔗 ᴜʀʟ: ${url}\n📄 ᴛɪᴛʟᴇ: ${title}\n📝 ᴅᴇsᴄ: ${desc}\n\n📶 sᴛᴀᴛᴜs: ${res.status} ${res.statusText}\n🛡️ sᴀғᴇᴛʏ: ${isSafe}\n⚡ sᴘᴇᴇᴅ: ${ms}ᴍs\n📦 sɪᴢᴇ: ${sizeKB} ᴋʙ\n🧾 ᴛʏᴘᴇ: ${res.headers.get("content-type") || "ᴜɴᴋɴᴏᴡɴ"}\n🌐 ғɪɴᴀʟ ᴜʀʟ: ${res.url}`;
    await sock.sendMessage(m.chat,{text: reply},{quoted:m});
  }catch(e){
    await sock.sendMessage(m.chat,{text:`❌ ᴄᴏᴜʟᴅ ɴᴏᴛ ᴄʜᴇᴄᴋ ʟɪɴᴋ\n🔗 ᴜʀʟ: ${url}\n⚠️ ᴇʀʀᴏʀ: ${e.message.slice(0,100)}`},{quoted:m});
  }
}
}
