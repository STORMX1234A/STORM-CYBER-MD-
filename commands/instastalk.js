'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "instastalk",
  aliases: ["instastalkstorm", "igstalk", "iginfo"],
  description: "Stalk Instagram user - owner only",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const toNum = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    const chatId = m.chat || m.key?.remoteJid;
    const sender = toNum(m.sender || m.key?.participant || m.key?.remoteJid);
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;

    const owners = config.owner || config.owners || config.ownerNumber || config.ownerNumbers || [];
    const ownerList = Array.isArray(owners) ? owners : [owners];
    const ownerNums = ownerList.map(o => toNum(typeof o === 'object' ? (o.number || o.id || o.jid) : o)).filter(Boolean);
    const botNum = toNum(sock.user?.id);
    if (ownerNums.length > 0 && !ownerNums.includes(sender) && sender !== botNum) {
      await react("🚫");
      await sock.sendMessage(chatId, { text: `${toSC("this command is for owner only")}\n${footer}` }, { quoted: m });
      return;
    }

    try {
      let input = (args[0] || '').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("send instagram username")}\n${toSC("example: .instastalk cristiano")}\n${footer}` }, { quoted: m });
        return;
      }
      input = input.replace('https://www.instagram.com/', '').replace('https://instagram.com/', '').replace('instagram.com/', '').replace('@', '').split('/')[0].split('?')[0].trim();
      await react("📸");

      let user = null;

      // 1. Instagram web_profile_info API
      try {
        const r = await fetch(`https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(input)}`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'X-IG-App-ID': '936619743392459',
            'Accept': 'application/json'
          }
        });
        const d = await r.json();
        if (d?.data?.user) user = d.data.user;
      } catch {}

      // 2. Fallback - public scraper API
      if (!user) {
        try {
          const r = await fetch(`https://instagram-profile1.p.rapidapi.com/getprofile/${encodeURIComponent(input)}`, {
            headers: { 'User-Agent': 'Mozilla/5.0' }
          });
          const d = await r.json();
          if (d?.username) user = { username: d.username, full_name: d.full_name, biography: d.biography, follower_count: d.followers, following_count: d.following, media_count: d.posts, is_verified: d.is_verified, is_private: d.is_private, profile_pic_url_hd: d.profile_pic_url };
        } catch {}
      }

      if (!user) throw new Error("user not found / private API blocked - try again later");

      const username = user.username || input;
      const fullName = user.full_name || user.fullName || 'unknown';
      const bio = (user.biography || 'no bio').slice(0, 250);
      const followers = Number(user.follower_count || user.edge_followed_by?.count || 0).toLocaleString();
      const following = Number(user.following_count || user.edge_follow?.count || 0).toLocaleString();
      const posts = Number(user.media_count || user.edge_owner_to_timeline_media?.count || 0).toLocaleString();
      const verified = user.is_verified ? '✅ Yes' : '❌ No';
      const priv = user.is_private ? '🔒 Private' : '🌍 Public';
      const category = user.category_name || user.category || 'none';
      const external = user.external_url || 'none';
      const pic = user.profile_pic_url_hd || user.profile_pic_url || '';

      const text = `${toSC("ig stalk result")}\n\n` +
        `📸 ${toSC("username")}: @${username}\n` +
        `👤 ${toSC("name")}: ${fullName}\n` +
        `📝 ${toSC("bio")}: ${bio}\n` +
        `✔️ ${toSC("verified")}: ${verified}\n` +
        `🔐 ${toSC("account")}: ${priv}\n` +
        `📂 ${toSC("category")}: ${category}\n` +
        `👥 ${toSC("followers")}: ${followers}\n` +
        `👣 ${toSC("following")}: ${following}\n` +
        `🖼️ ${toSC("posts")}: ${posts}\n` +
        `🔗 ${toSC("website")}: ${external}\n` +
        `🔗 ${toSC("link")}: https://instagram.com/${username}\n${footer}`;

      if (pic) {
        try {
          const res = await fetch(pic, { headers: { 'User-Agent': 'Mozilla/5.0' } });
          const buf = Buffer.from(await res.arrayBuffer());
          await sock.sendMessage(chatId, { image: buf, caption: text }, { quoted: m });
        } catch {
          await sock.sendMessage(chatId, { text }, { quoted: m });
        }
      } else {
        await sock.sendMessage(chatId, { text }, { quoted: m });
      }
      await react("✔️");

    } catch (e) {
      console.log('[instastalk]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("instastalk failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
