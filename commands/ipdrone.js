'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function isIP(s){ return /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/.test(s); }
export default {
  name: "ipdrone",
  description: "Track IP - location, ISP, timezone, coords",
  aliases: ["ip", "iplookup", "iptrack", "ipinfo", "trackip"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      const input = (args[0] || '').trim();
      if(!input || !isIP(input)){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("usage")}: .ipdrone <ip>\n${toSC("example")}: .ipdrone 8.8.8.8\n${toSC("example")}: .ipdrone 102.134.55.12\n${footer}` }, { quoted: m });
      }
      await react('🛰️');
      const r = await fetch(`http://ip-api.com/json/${input}?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,reverse,mobile,proxy,hosting,query`);
      const j = await r.json();
      if(j.status !== 'success'){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} - ${j.message || 'invalid ip'}\n${footer}` }, { quoted: m });
      }
      const map = `https://www.google.com/maps?q=${j.lat},${j.lon}`;
      const text = `🛰️ ${toSC("ip drone - tracked")}\n\n` +
        `🌐 ${toSC("ip")}: ${j.query}\n` +
        `🏳️ ${toSC("country")}: ${j.country} (${j.countryCode})\n` +
        `🏙️ ${toSC("city")}: ${j.city || '-'}, ${j.regionName || '-'} (${j.region || '-'})\n` +
        `📮 ${toSC("zip")}: ${j.zip || '-'}\n` +
        `📍 ${toSC("coords")}: ${j.lat}, ${j.lon}\n` +
        `🕐 ${toSC("timezone")}: ${j.timezone}\n\n` +
        `📡 ${toSC("isp")}: ${j.isp}\n` +
        `🏢 ${toSC("org")}: ${j.org}\n` +
        `🔢 ${toSC("as")}: ${j.as}\n` +
        `🔄 ${toSC("reverse")}: ${j.reverse || '-'}\n\n` +
        `📱 ${toSC("mobile")}: ${j.mobile ? 'Yes' : 'No'}\n` +
        `🕵️ ${toSC("proxy")}: ${j.proxy ? 'Yes' : 'No'}\n` +
        `☁️ ${toSC("hosting")}: ${j.hosting ? 'Yes' : 'No'}\n\n` +
        `🗺️ ${toSC("map")}: ${map}\n\n` +
        `${footer}`;
      // Send with location + text
      try {
        await sock.sendMessage(chatId, { location: { degreesLatitude: j.lat, degreesLongitude: j.lon } }, { quoted: m });
      } catch(_){}
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[ipdrone]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
