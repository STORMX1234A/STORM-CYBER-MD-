'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "link-scan",
  aliases: ["linkscan", "scanlink", "safelink"],
  description: "Scan link safety",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = (args[0] || '').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("send link to scan")}\n${toSC("example: .link-scan https://google.com")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🔍");
      let url = input.startsWith('http') ? input : 'https://' + input;
      let u;
      try { u = new URL(url); } catch { throw new Error("invalid link"); }
      const suspicious = ['.tk','.ml','.ga','.cf','.gq','bit.ly','tinyurl','free','login','verify','secure','update','gift','crypto','airdrop'];
      const isSuspicious = suspicious.some(s => url.toLowerCase().includes(s));
      const hasHttps = u.protocol === 'https:';
      const hasIP = /^\d+\.\d+\.\d+\.\d+$/.test(u.hostname);
      let score = 100;
      if (!hasHttps) score -= 30;
      if (hasIP) score -= 30;
      if (isSuspicious) score -= 25;
      if (u.hostname.length > 30) score -= 10;
      const verdict = score >= 80 ? '✅ SAFE' : score >= 50 ? '⚠️ SUSPICIOUS - BE CAREFUL' : '🚨 DANGEROUS - DO NOT OPEN';
      const text = `${toSC("link scan result")}\n\n` +
        `🔗 ${toSC("link")}: ${url}\n` +
        `🌐 ${toSC("domain")}: ${u.hostname}\n` +
        `🔒 ${toSC("https")}: ${hasHttps ? 'Yes' : 'No'}\n` +
        `🔢 ${toSC("ip based")}: ${hasIP ? 'Yes' : 'No'}\n` +
        `📊 ${toSC("safety score")}: ${score}/100\n` +
        `⚖️ ${toSC("verdict")}: ${verdict}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[link-scan]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("link-scan failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
