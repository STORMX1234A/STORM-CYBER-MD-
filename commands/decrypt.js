'use strict'
import crypto from 'crypto';
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function decrypt(encText, password){
  const [ivHex, enc] = encText.split(':');
  if(!ivHex || !enc) throw new Error('bad format');
  const key = crypto.createHash('sha256').update(password).digest();
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  let out = decipher.update(enc, 'hex', 'utf8');
  out += decipher.final('utf8');
  return out;
}
export default {
  name: "decrypt",
  description: "Decrypt AES-256 text",
  aliases: ["dec", "decode", "unlock"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      const full = args.join(' ').trim();
      if(!full || !full.includes('|')){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("usage")}: .decrypt <password> | <encrypted>\n${toSC("example")}: .decrypt stormx | ab12:cd34...\n${footer}` }, { quoted: m });
      }
      const [p, t] = full.split('|');
      const password = p.trim() || 'stormx';
      const encText = t.trim();
      await react('🔓');
      const dec = decrypt(encText, password);
      await sock.sendMessage(chatId, { text: `🔓 ${toSC("decrypted")}\n\n${dec}\n\n${footer}` }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[decrypt]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("wrong password or bad encrypted text")}\n${footer}` }, { quoted: m });
    }
  }
};
