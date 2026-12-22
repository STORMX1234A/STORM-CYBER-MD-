'use strict'
import crypto from 'crypto';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function encrypt(text, password){
  const key = crypto.createHash('sha256').update(password).digest();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let enc = cipher.update(text, 'utf8', 'hex');
  enc += cipher.final('hex');
  return iv.toString('hex') + ':' + enc;
}
export default {
  name: "encrypt",
  description: "Encrypt text with AES-256",
  aliases: ["enc", "encode", "lock"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      const full = args.join(' ').trim();
      if(!full){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("usage")}:\n.encrypt hello world\n.encrypt mypass | hello world\n\n${toSC("then decrypt with")}: .decrypt <password> | <encrypted>\n${footer}` }, { quoted: m });
      }
      let password = 'stormx', text = full;
      if(full.includes('|')){
        const [p, t] = full.split('|');
        if(p.trim()) password = p.trim();
        text = t.trim();
      }
      if(!text) return await sock.sendMessage(chatId, { text: `❌ ${toSC("no text to encrypt")}\n${footer}` }, { quoted: m });
      await react('🔒');
      const enc = encrypt(text, password);
      await sock.sendMessage(chatId, { text: `🔒 ${toSC("encrypted")} (AES-256)\n\n` +
        `🔑 ${toSC("password")}: ${password === 'stormx' ? 'stormx (default)' : password}\n\n` +
        `📦 ${toSC("encrypted text")}:\n\`\`\`${enc}\`\`\`\n\n` +
        `🔓 ${toSC("to decrypt")}: .decrypt ${password} | ${enc}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[encrypt]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")}\n${footer}` }, { quoted: m });
    }
  }
};
