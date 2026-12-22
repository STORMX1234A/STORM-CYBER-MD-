'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "ttstalk",
  aliases: ["ttstalkstorm", "ttinfo", "ttuser"],
  description: "Stalk TikTok user - owner only",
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
        await sock.sendMessage(chatId, { text: `${toSC("send tiktok username")}\n${toSC("example: .ttstalk @charlidamelio")}\n${toSC("example: .ttstalk mrbeast")}\n${footer}` }, { quoted: m });
        return;
      }
      // clean @ / url
      input = input.replace('https://www.tiktok.com/', '').replace('https://tiktok.com/', '').replace('tiktok.com/', '').replace('@', '').split('/')[0].split('?')[0].trim();
      await react("🎵");

      let user = null;

      // 1. tikwm api
      try {
        const r = await fetch(`https://www.tikwm.com/api/user/info?unique_id=${encodeURIComponent(input)}`, {
          headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        const d = await r.json();
        if (d?.data?.user) user = d.data.user;
        else if (d?.data) user = d.data;
      } catch {}

      // 2. fallback - tikwm search
      if (!user) {
        try {
          const r = await fetch(`https://www.tikwm.com/api/user/search?keywords=${encodeURIComponent(input)}&count=1`, {
            headers: { 'User-Agent': 'Mozilla/5.0' }
          });
          const d = await r.json();
          user = d?.data?.user_list?.[0]?.user_info || d?.data?.[0] || null;
        } catch {}
      }

      if (!user) throw new Error("user not found");

      const stats = user.stats || {};
      const username = user.unique_id || user.uniqueId || input;
      const nickname = user.nickname || 'unknown';
      const bio = (user.signature || 'no bio').slice(0, 250);
      const followers = Number(stats.follower_count || stats.followerCount || 0).toLocaleString();
      const following = Number(stats.following_count || stats.followingCount || 0).toLocaleString();
      const likes = Number(stats.heart_count || stats.heartCount || stats.total_favorited || 0).toLocaleString();
      const videos = Number(stats.video_count || stats.videoCount || 0).toLocaleString();
      const friends = Number(stats.friend_count || stats.friendCount || 0).toLocaleString();
      const verified = user.verified ? '✅ Yes' : '❌ No';
      const avatar = user.avatar_larger?.url_list?.[0] || user.avatar_medium?.url_list?.[0] || user.avatar_thumb?.url_list?.[0] || user.avatarLarger || '';
      const secUid = user.sec_uid || 'unknown';

      const text = `${toSC("tt stalk result")}\n\n` +
        `🎵 ${toSC("username")}: @${username}\n` +
        `👤 ${toSC("nickname")}: ${nickname}\n` +
        `📝 ${toSC("bio")}: ${bio}\n` +
        `✔️ ${toSC("verified")}: ${verified}\n` +
        `👥 ${toSC("followers")}: ${followers}\n` +
        `👣 ${toSC("following")}: ${following}\n` +
        `❤️ ${toSC("total likes")}: ${likes}\n` +
        `🎬 ${toSC("videos")}: ${videos}\n` +
        `👯 ${toSC("friends")}: ${friends}\n` +
        `🆔 ${toSC("sec uid")}: ${secUid.slice(0, 20)}...\n` +
        `🔗 ${toSC("link")}: https://tiktok.com/@${username}\n${footer}`;

      if (avatar) {
        try {
          const res = await fetch(avatar, { headers: { 'User-Agent': 'Mozilla/5.0' } });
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
      console.log('[ttstalk]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("ttstalk failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
