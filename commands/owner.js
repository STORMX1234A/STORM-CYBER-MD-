'use strict'

export default {
  name: "owner",
  aliases: ["creator", "cyber", "stormowner", "xowner"],
  category: "general",

  execute: async (sock, m) => {
    const toSC = (s) => {
      const mp = { a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('')
    };

    try {
      const ownerNumber = "256742842515";
      const name = toSC("storm x");

      const vcard = 
`BEGIN:VCARD
VERSION:3.0
FN:${name}
ORG:${toSC("storm-cyber-md")};
TEL;type=CELL;type=VOICE;waid=${ownerNumber}:+${ownerNumber}
END:VCARD`;

      await sock.sendMessage(m.chat, {
        contacts: {
          displayName: name,
          contacts: [{ vcard }]
        }
      }, { quoted: m });

      try { await sock.sendMessage(m.chat, { react: { text: "👑", key: m.key } }); } catch {}

    } catch (e) {
      console.log('[OWNER ERROR]', e?.message || e);
    }
  }
}
