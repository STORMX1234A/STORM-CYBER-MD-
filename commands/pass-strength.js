'use strict'
import config from '../config.js';

export default {
  name: "pass-strength",
  aliases: ["passstrength", "checkpass"],
  description: "Check password strength",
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
        await sock.sendMessage(chatId, { text: `${toSC("send password to check")}\n${toSC("example: .pass-strength MyPass123!")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🔍");
      let score = 0;
      const checks = [];
      if (input.length >= 8) { score += 20; checks.push('✅ Length 8+'); } else checks.push('❌ Length < 8');
      if (input.length >= 12) score += 10;
      if (/[a-z]/.test(input)) { score += 15; checks.push('✅ Lowercase'); } else checks.push('❌ No lowercase');
      if (/[A-Z]/.test(input)) { score += 15; checks.push('✅ Uppercase'); } else checks.push('❌ No uppercase');
      if (/[0-9]/.test(input)) { score += 15; checks.push('✅ Numbers'); } else checks.push('❌ No numbers');
      if (/[^A-Za-z0-9]/.test(input)) { score += 15; checks.push('✅ Symbols'); } else checks.push('❌ No symbols');
      if (!/(123|abc|password|qwerty)/i.test(input)) score += 10; else checks.push('❌ Common pattern');
      const level = score >= 85 ? '🔥 VERY STRONG' : score >= 65 ? '✅ STRONG' : score >= 45 ? '⚠️ MEDIUM' : '🚨 WEAK';
      const text = `${toSC("password strength")}\n\n📊 ${toSC("score")}: ${score}/100\n⚖️ ${toSC("level")}: ${level}\n\n${checks.join('\n')}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[pass-strength]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("pass-strength failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
