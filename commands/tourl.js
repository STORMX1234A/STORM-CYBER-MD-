'use strict'
import fetch from 'node-fetch';
import FormData from 'form-data';
import config from '../config.js';
export default {
  name: "tourl",
  aliases: ["tourl2", "getlink"],
  description: "Upload replied-to images, videos, or documents and return a temporary link.",
  usage: ".tourl (reply to an image, video, or document)", 
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const hasMedia = m.message?.imageMessage || quoted?.imageMessage || m.message?.videoMessage || quoted?.videoMessage || m.message?.documentMessage || quoted?.documentMessage;
      if (!hasMedia) {
        await sock.sendMessage(chatId, { text: `${toSC("reply to image / video / file with .tourl")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🔗");
      let target = m;
      if (quoted) {
        const ctx = m.message?.extendedTextMessage?.contextInfo;
        target = { key: { remoteJid: chatId, id: ctx?.stanzaId, participant: ctx?.participant }, message: quoted };
      }
      const buf = await sock.downloadMediaMessage(target);
      const form = new FormData();
      form.append('file', buf, { filename: 'storm.jpg' });
      const r = await fetch('https://tmpfiles.org/api/v1/upload', { method: 'POST', body: form });
      const d = await r.json();
      let url = d?.data?.url || d?.url;
      if (!url) throw new Error("upload failed");
      url = url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
      const text = `🔗 ${toSC("upload done")}\n\n✅ ${toSC("link")}: ${url}\n⚠️ ${toSC("link expires in 60 mins")}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("tourl failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
