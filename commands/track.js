'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "track",
  description: "Check number info - country/carrier/WhatsApp, NOT live location",
  aliases: ["numinfo", "numberinfo", "checknum"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      let num = (args[0]||'').replace(/[^0-9+]/g,'');
      if(num.startsWith('0')) num = '256' + num.slice(1);
      if(num.startsWith('+')) num = num.slice(1);
      if(!num || num.length < 9){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("usage")}: .track 2567xxxxxxx\n${toSC("example")}: .track 256700123456\n\n⚠️ ${toSC("this does not show live location. only the owner can share location.")}\n${footer}` }, { quoted: m });
      }
      await react('🔍');
      // Country / carrier from number prefix - Uganda
      let country = 'Unknown', carrier = 'Unknown';
      if(num.startsWith('256')){
        country = 'Uganda 🇺🇬';
        const p = num.slice(3,5);
        if(['77','78','76','70'].includes(p)) carrier = 'MTN Uganda';
        else if(['75','74'].includes(p)) carrier = 'Airtel Uganda';
        else if(['79'].includes(p)) carrier = 'Airtel Uganda';
        else if(['71'].includes(p)) carrier = 'UTL / Africell';
      } else if(num.startsWith('254')) { country='Kenya 🇰🇪'; carrier='Safaricom / Airtel KE'; }
      else if(num.startsWith('255')) { country='Tanzania 🇹🇿'; carrier='Vodacom / Airtel TZ'; }
      else if(num.startsWith('250')) { country='Rwanda 🇷🇼'; carrier='MTN Rwanda'; }
      else if(num.startsWith('1')) { country='USA / Canada 🇺🇸'; carrier='US Carrier'; }
      else if(num.startsWith('44')) { country='UK 🇬🇧'; carrier='UK Carrier'; }
      // Check if on WhatsApp
      let onWa = 'Unknown';
      try {
        const res = await sock.onWhatsApp(num + '@s.whatsapp.net');
        onWa = res?.[0]?.exists ? 'Yes ✅' : 'No ❌';
      } catch(_){}
      await sock.sendMessage(chatId, { text:
        `🔍 ${toSC("number info")}\n\n` +
        `📱 ${toSC("number")}: +${num}\n` +
        `🌍 ${toSC("country")}: ${country}\n` +
        `📡 ${toSC("carrier")}: ${carrier}\n` +
        `💬 ${toSC("on whatsapp")}: ${onWa}\n` +
        `🔗 wa.me/${num}\n\n` +
        `⚠️ ${toSC("live location")}: ${toSC("not possible without owner sharing it")}\n` +
        `${toSC("ask them to send")}: WhatsApp > Attach > Location > Share live location\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[track]', e);
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}\n${footer}` }, { quoted: m });
    }
  }
};
