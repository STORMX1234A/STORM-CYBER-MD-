'use strict'
import crypto from 'crypto';
import config from '../config.js';

export default {
  name: "hash-gen",
  aliases: ["encodehash"],
  description: "Generate hashes",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = args.join(' ').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("send text to hash")}\n${toSC("example: .hash-gen hello")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🔐");
      const md5 = crypto.createHash('md5').update(input).digest('hex');
      const sha1 = crypto.createHash('sha1').update(input).digest('hex');
      const sha256 = crypto.createHash('sha256').update(input).digest('hex');
      const sha512 = crypto.createHash('sha512').update(input).digest('hex');
      const b64 = Buffer.from(input).toString('base64');
      const text = `${toSC("hash generated")}\n\n📝 ${toSC("text")}: ${input}\n\n🔹 MD5: \`${md5}\`\n🔹 SHA1: \`${sha1}\`\n🔹 SHA256: \`${sha256}\`\n🔹 SHA512: \`${sha512.slice(0,64)}...\`\n🔹 Base64: \`${b64}\`\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[hash-gen]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("hash-gen failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
