import fs from 'fs';
import path from 'path';

function toSC(s) {
  const mp = {
    a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ғ',
    g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ',
    m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ',
    s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x',
    y:'ʏ', z:'ᴢ'
  };

  return s.toLowerCase().split('').map(c => mp[c] || c).join('');
}

const DIR = './database';

function getFile(botId) {
  return path.join(DIR, `antigroupmention_${botId}.json`);
}

function load(botId) {
  try {
    const file = getFile(botId);
    if (!fs.existsSync(file)) return {};
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

function save(botId, data) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(getFile(botId), JSON.stringify(data, null, 2));
}

export default {
  name: 'antigroupmention',
  aliases: ['antigm', 'antigmentioned', 'antigroupmentioned'],

  execute: async (sock, m, args) => {
    if (!m.isGroup) {
      return sock.sendMessage(m.chat, {
        text: `❌ ${toSC('group only')}`
      }, { quoted: m });
    }

    // OWNER ONLY
    if (!m.isDevOwner && !m.isSubBotOwner && !m.isOwner) {
      return sock.sendMessage(m.chat, {
        text: `⛔ ${toSC('only bot owners can use this command')}`
      }, { quoted: m });
    }

    const botId = m.botNumber;
    if (!botId) {
      return sock.sendMessage(m.chat, {
        text: `❌ ${toSC('bot identity unavailable')}`
      }, { quoted: m });
    }

    const db = load(botId);
    const act = args[0]?.toLowerCase();

    await sock.sendMessage(m.chat, {
      react: { text: '🚫', key: m.key }
    });

    if (!act) {
      const status = db[m.chat]?.enabled
        ? `✅ ${toSC('on')}`
        : `❌ ${toSC('off')}`;

      const txt =
        `🚫 ${toSC('anti group mention')}\n\n` +
        `${toSC('status')}: ${status}\n\n` +
        `${toSC('use')}:\n` +
        `.antigroupmention on - ${toSC('enable')}\n` +
        `.antigroupmention off - ${toSC('disable')}\n\n` +
        `> ${toSC('powered by storm cyber md')}`;

      return sock.sendMessage(m.chat, {
        text: txt
      }, { quoted: m });
    }

    if (act === 'on') {
      db[m.chat] = { enabled: true };
      save(botId, db);

      return sock.sendMessage(m.chat, {
        text: `✅ ${toSC('antigroupmention enabled')}`
      }, { quoted: m });
    }

    if (act === 'off') {
      db[m.chat] = { enabled: false };
      save(botId, db);

      return sock.sendMessage(m.chat, {
        text: `❌ ${toSC('antigroupmention disabled')}`
      }, { quoted: m });
    }

    return sock.sendMessage(m.chat, {
      text: `${toSC('invalid option')}\n\n.antigroupmention on\n.antigroupmention off`
    }, { quoted: m });
  }
};
