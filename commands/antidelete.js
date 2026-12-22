import fs from 'fs';
import path from 'path';

function toSC(s) {
  const mp = {
    a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ',
    f:'ғ', g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ',
    k:'ᴋ', l:'ʟ', m:'ᴍ', n:'ɴ', o:'ᴏ',
    p:'ᴘ', q:'ǫ', r:'ʀ', s:'s', t:'ᴛ',
    u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x', y:'ʏ', z:'ᴢ'
  };

  return s.toLowerCase().split('').map(c => mp[c] || c).join('');
}

const DIR = './database';

function cleanNumber(value) {
  return String(value || '').replace(/\D/g, '');
}

function normalizeJid(value) {
  return String(value || '')
    .toLowerCase()
    .split(':')[0]
    .trim();
}

function getFile(botId) {
  return path.join(DIR, `antidelete_${cleanNumber(botId)}.json`);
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

async function checkAdmin(sock, m) {
  if (m.isSenderAdmin) return true;

  try {
    const metadata = await sock.groupMetadata(m.chat);

    const senderIds = [
      m.sender,
      m.key?.participant,
      m.key?.participantAlt,
      m.key?.participantLid,
      m.senderNum
    ].filter(Boolean);

    const senderJids = new Set(senderIds.map(normalizeJid));
    const senderNumbers = new Set(senderIds.map(cleanNumber).filter(Boolean));

    return Boolean(metadata.participants?.some(p => {
      if (!['admin', 'superadmin'].includes(p.admin)) {
        return false;
      }

      const participantIds = [
        p.id,
        p.jid,
        p.lid,
        p.phoneNumber,
        p.phone
      ].filter(Boolean);

      return participantIds.some(id => {
        const jid = normalizeJid(id);
        const number = cleanNumber(id);

        return senderJids.has(jid) ||
          (number && senderNumbers.has(number));
      });
    }));
  } catch (error) {
    console.error('[ANTIDELETE ADMIN CHECK]', error.message);
    return false;
  }
}

export default {
  name: 'antidelete',
  aliases: ['antidel', 'ad'],

  execute: async (sock, m, args) => {
    if (!m.isGroup) {
      return sock.sendMessage(
        m.chat,
        { text: `❌ ${toSC('group only')}` },
        { quoted: m }
      );
    }

    const isAdmin = Boolean(
      m.isSenderAdmin ||
      m.isOwner ||
      m.isSubBotOwner ||
      m.isDevOwner ||
      await checkAdmin(sock, m)
    );

    if (!isAdmin) {
      return sock.sendMessage(
        m.chat,
        {
          text: `⛔ ${toSC('only group admins can change antidelete mode')}`
        },
        { quoted: m }
      );
    }

    const botId = cleanNumber(m.botNumber);

    if (!botId) {
      return sock.sendMessage(
        m.chat,
        { text: toSC('bot account number is unavailable') },
        { quoted: m }
      );
    }

    const db = load(botId);
    const act = String(args[0] || '').toLowerCase();

    await sock.sendMessage(m.chat, {
      react: { text: '🛡️', key: m.key }
    }).catch(() => {});

    if (!['inbox', 'same', 'off'].includes(act)) {
      const current = db[m.chat]?.mode || 'off';

      return sock.sendMessage(
        m.chat,
        {
          text:
            `🛡️ ${toSC('anti-delete settings')}\n\n` +
            `${toSC('usage')}:\n` +
            `.antidelete inbox\n` +
            `.antidelete same\n` +
            `.antidelete off\n\n` +
            `${toSC('current mode')}: ${toSC(current)}\n\n` +
            `${toSC('inbox')}: ${toSC('deleted group messages go to this bot accounts own private chat')}\n\n` +
            `${toSC('same')}: ${toSC('deleted messages are restored in this group')}\n\n` +
            `${toSC('off')}: ${toSC('disable antidelete')}\n\n` +
            `> ${toSC('powered by storm x')}`
        },
        { quoted: m }
      );
    }

    if (act === 'off') {
      db[m.chat] = { mode: 'off' };
      save(botId, db);

      return sock.sendMessage(
        m.chat,
        {
          text:
            `❌ ${toSC('anti-delete disabled')}\n\n` +
            `> ${toSC('powered by storm x')}`
        },
        { quoted: m }
      );
    }

    db[m.chat] = {
      mode: act,
      enabled: true
    };

    save(botId, db);

    const explanation = act === 'inbox'
      ? toSC('deleted group messages will be sent to this bot accounts own private chat')
      : toSC('deleted messages will be restored in this group, except messages deleted by group admins');

    return sock.sendMessage(
      m.chat,
      {
        text:
          `✅ ${toSC('anti-delete activated')}\n\n` +
          `${toSC('mode')}: ${toSC(act)}\n` +
          `${explanation}\n\n` +
          `${toSC('group members: anti-delete is now enabled')}\n\n` +
          `> ${toSC('powered by storm x')}`
      },
      { quoted: m }
    );
  }
};
