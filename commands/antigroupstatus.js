import fs from 'fs';
import path from 'path';

const DIR = './database';

function digits(value) {
  return String(value || '').split(':')[0].replace(/\D/g, '');
}

function getFile(botId) {
  return path.join(DIR, `antigroupstatus_${botId}.json`);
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
  name: 'antigroupstatus',
  aliases: ['ags', 'groupstatusguard'],

  execute: async (sock, m, args) => {
    try {
      if (!m.isGroup) {
        return sock.sendMessage(m.chat, {
          text: '❌ ᴛʜɪs ᴄᴏᴍᴍᴀɴᴅ ᴡᴏʀᴋs ɪɴsɪᴅᴇ ɢʀᴏᴜᴘs ᴏɴʟʏ.'
        }, { quoted: m });
      }

      const authorised =
        m.isSenderAdmin ||
        m.isOwner ||
        m.isSubBotOwner ||
        m.isDevOwner;

      if (!authorised) {
        return sock.sendMessage(m.chat, {
          text: '⛔ ᴏɴʟʏ ɢʀᴏᴜᴘ ᴀᴅᴍɪɴs ᴀɴᴅ ʙᴏᴛ ᴏᴡɴᴇʀs ᴄᴀɴ ᴄᴏɴғɪɢᴜʀᴇ ᴛʜɪs.'
        }, { quoted: m });
      }

      const botId = digits(m.botNumber);

      if (!botId) {
        return sock.sendMessage(m.chat, {
          text: '❌ ʙᴏᴛ ɪᴅᴇɴᴛɪᴛʏ ᴜɴᴀᴠᴀɪʟᴀʙʟᴇ.'
        }, { quoted: m });
      }

      const db = load(botId);
      const action = (args[0] || 'status').toLowerCase();
      const mode = (args[1] || '').toLowerCase();

      if (action === 'on') {
        if (!mode) {
          return sock.sendMessage(m.chat, {
            text:
              '❌ ᴄʜᴏᴏsᴇ ᴀ ᴍᴏᴅᴇ.\n\n' +
              '.antigroupstatus on delete\n\n' +
              'ᴡᴀʀɴ ᴀɴᴅ ᴋɪᴄᴋ ᴀʀᴇ ɴᴏᴛ ʀᴇᴀᴅʏ ʏᴇᴛ.'
          }, { quoted: m });
        }

        if (mode !== 'delete') {
          return sock.sendMessage(m.chat, {
            text: '❌ ᴏɴʟʏ ᴅᴇʟᴇᴛᴇ ᴍᴏᴅᴇ ɪs ʙᴇɪɴɢ ᴛᴇsᴛᴇᴅ.'
          }, { quoted: m });
        }

        db[m.chat] = {
          enabled: true,
          mode: 'delete'
        };

        save(botId, db);

        return sock.sendMessage(m.chat, {
          text: '🛡️ ᴀɴᴛɪɢʀᴏᴜᴘsᴛᴀᴛᴜs ᴅᴇʟᴇᴛᴇ ᴍᴏᴅᴇ ᴇɴᴀʙʟᴇᴅ.'
        }, { quoted: m });
      }

      if (action === 'off') {
        db[m.chat] = {
          enabled: false,
          mode: db[m.chat]?.mode || 'delete'
        };

        save(botId, db);

        return sock.sendMessage(m.chat, {
          text: '❌ ᴀɴᴛɪɢʀᴏᴜᴘsᴛᴀᴛᴜs ᴅɪsᴀʙʟᴇᴅ.'
        }, { quoted: m });
      }

      if (action === 'status') {
        const setting = db[m.chat] || {};
        const enabled = setting.enabled === true;

        return sock.sendMessage(m.chat, {
          text:
            '🛡️ ᴀɴᴛɪɢʀᴏᴜᴘsᴛᴀᴛᴜs\n\n' +
            `sᴛᴀᴛᴜs: ${enabled ? '✅ ᴏɴ' : '❌ ᴏғғ'}\n` +
            `ᴍᴏᴅᴇ: ${setting.mode || 'ɴᴏᴛ sᴇʟᴇᴄᴛᴇᴅ'}\n\n` +
            '.antigroupstatus on delete\n' +
            '.antigroupstatus off\n' +
            '.antigroupstatus status'
        }, { quoted: m });
      }

      return sock.sendMessage(m.chat, {
        text: '❌ ᴜsᴇ: .antigroupstatus on delete, off, or status'
      }, { quoted: m });

    } catch (error) {
      console.error('[ANTIGROUPSTATUS COMMAND]', error);

      return sock.sendMessage(m.chat, {
        text: '❌ ᴀɴᴛɪɢʀᴏᴜᴘsᴛᴀᴛᴜs ᴄᴏᴍᴍᴀɴᴅ ғᴀɪʟᴇᴅ.'
      }, { quoted: m });
    }
  }
};
