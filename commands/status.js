import os from 'os';

export default{
name:"status",
execute: async(sock,m,args)=>{
  await sock.sendMessage(m.chat,{react:{text:"⚡",key:m.key}}).catch(()=>{});
  let start = Date.now();
  let msg = await sock.sendMessage(m.chat,{text:"ᴄʜᴇᴄᴋɪɴɢ... ⚡"},{quoted:m});
  let ping = Date.now() - start;

  let up = process.uptime();
  let d = Math.floor(up / 86400);
  let h = Math.floor(up % 86400 / 3600);
  let mi = Math.floor(up % 3600 / 60);
  let s = Math.floor(up % 60);
  let uptime = `${d}ᴅ ${h}ʜ ${mi}ᴍ ${s}s`;

  let used = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
  let total = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);
  let free = (os.freemem() / 1024 / 1024 / 1024).toFixed(2);
  let time = new Date().toLocaleString("en-UG", { timeZone: "Africa/Kampala" });

  let text = `⚡ sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ - sᴛᴀᴛᴜs ⚡\n\n✅ ʙᴏᴛ: ᴏɴʟɪɴᴇ\n🚀 ᴘɪɴɢ: ${ping}ᴍs\n⏰ ᴜᴘᴛɪᴍᴇ: ${uptime}\n\n💾 ᴍᴇᴍᴏʀʏ: ${used} ᴍʙ ᴜsᴇᴅ\n🧠 ʀᴀᴍ: ${free} ɢʙ ғʀᴇᴇ / ${total} ɢʙ ᴛᴏᴛᴀʟ\n🖥️ ᴘʟᴀᴛғᴏʀᴍ: ${os.platform()} ${os.arch()}\n📦 ɴᴏᴅᴇ: ${process.version}\n🕒 ᴛɪᴍᴇ: ${time}`;

  await sock.sendMessage(m.chat,{text, edit: msg.key}).catch(async()=>{
    await sock.sendMessage(m.chat,{text},{quoted:m});
  });
}
}
