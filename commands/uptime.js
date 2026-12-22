'use strict'
import fs from 'fs';

function toSC(s){const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')}

// REAL persistent start time - survives restart
if(!fs.existsSync('./data')) fs.mkdirSync('./data');
const uptimeFile = './data/uptime.json';
let startTime;
if(fs.existsSync(uptimeFile)){
  startTime = JSON.parse(fs.readFileSync(uptimeFile)).startTime;
} else {
  startTime = Date.now();
  fs.writeFileSync(uptimeFile, JSON.stringify({ startTime }));
}

export default {
  name: "uptime",
  aliases: ["up", "runtime"],
  execute: async (sock, m, args) => {
    try {
      const diff = Date.now() - startTime;
      const totalSec = Math.floor(diff / 1000);

      const years = Math.floor(totalSec / (365*86400));
      const months = Math.floor((totalSec % (365*86400)) / (30*86400));
      const weeks = Math.floor((totalSec % (30*86400)) / (7*86400));
      const days = Math.floor((totalSec % (7*86400)) / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const minutes = Math.floor((totalSec % 3600) / 60);
      const seconds = totalSec % 60;

      let parts = [];
      if(years > 0) parts.push(`${years} ${toSC("year")}${years > 1 ? "s" : ""}`);
      if(months > 0) parts.push(`${months} ${toSC("month")}${months > 1 ? "s" : ""}`);
      if(weeks > 0) parts.push(`${weeks} ${toSC("week")}${weeks > 1 ? "s" : ""}`);
      if(days > 0) parts.push(`${days} ${toSC("day")}${days !== 1 ? "s" : ""}`);
      if(hours > 0) parts.push(`${hours} ${toSC("hour")}${hours !== 1 ? "s" : ""}`);
      if(minutes > 0) parts.push(`${minutes} ${toSC("minute")}${minutes !== 1 ? "s" : ""}`);
      parts.push(`${seconds} ${toSC("second")}${seconds !== 1 ? "s" : ""}`);

      const started = new Date(startTime).toLocaleString('en-GB', { timeZone: 'Africa/Kampala', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

      await sock.sendMessage(m.chat, {
        text: `> ${toSC("uptime")}: ${parts.join(" ")}\n> ${toSC("time")}: ${hours}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}\n> ${toSC("started")}: ${started}\n> ${toSC("status")}: ${toSC("online")}\n> ${toSC("powered by storm")} 𝐗`
      }, { quoted: m });

    } catch (e) {
      await sock.sendMessage(m.chat, { text: `> ${toSC("failed")}: ${e.message}` }, { quoted: m });
    }
  }
};
