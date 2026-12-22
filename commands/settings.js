import fs from 'fs';
import { getAISettings } from '../whatsapp/aiResponder.js';

function readJSON(file) {
  try {
    if (!fs.existsSync(file)) return {};
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

function getBotNumber(sock, m) {
  return String(m?.botNumber || sock.user?.id || sock.user?.jid || '')
    .replace(/\D/g, '');
}

function status(value) {
  return value ? 'ᴏɴ ✅' : 'ᴏғғ ❌';
}

async function getSettingsImage() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch(
        'https://files.catbox.moe/pznw3z.jpg',
        { signal: controller.signal }
      );

      if (!response.ok) return null;

      const buffer = Buffer.from(await response.arrayBuffer());
      if (!buffer.length || buffer.length >= 800 * 1024) return null;

      return buffer;
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    return null;
  }
}

export default {
  name: 'settings',
  aliases: ['botsettings', 'config'],

  execute: async (sock, m, args) => {
    try {
      if (!m.isOwner && !m.isSubBotOwner) {
        return sock.sendMessage(m.chat, {
          text: '🔐 ᴏᴡɴᴇʀ ᴏɴʟʏ'
        }, { quoted: m });
      }

      const botId = getBotNumber(sock, m);

      if (!botId) {
        return sock.sendMessage(m.chat, {
          text: '❌ ᴄᴏᴜʟᴅ ɴᴏᴛ ɪᴅᴇɴᴛɪғʏ ᴛʜɪs ʙᴏᴛ.'
        }, { quoted: m });
      }

      const base = './database';
      const group = m.isGroup ? m.chat : null;

      const autoReact = readJSON(`${base}/autoreact_${botId}.json`);
      const autoTyping = readJSON(`${base}/autotyping_${botId}.json`);
      const autoStatus = readJSON(`${base}/autostatus_${botId}.json`);
      const callBlock = readJSON(`${base}/callblock_${botId}.json`);

      const aiSettings = getAISettings(botId) || {};

      const lines = [
        '╭─〔 sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ 〕',
        '│',
        '│ ᴀᴜᴛᴏ sᴇᴛᴛɪɴɢs',
        `│ ᴀᴜᴛᴏʀᴇᴀᴄᴛ : ${status(autoReact.enabled)}`,
        `│ ᴀᴜᴛᴏᴛʏᴘɪɴɢ : ${status(autoTyping.enabled)}`,
        `│ ᴀᴜᴛᴏsᴛᴀᴛᴜs : ${status(autoStatus.enabled)}`,
        `│ ᴀᴜᴛᴏʀᴇᴘʟʏ : ${status(aiSettings.autoreplyPrivate)}`,
        `│ ᴄᴀʟʟʙʟᴏᴄᴋ : ${status(callBlock.enabled)}`
      ];

      if (group) {
        const antiLink = readJSON(`${base}/antilink_${botId}.json`);
        const antiLink2 = readJSON(`${base}/antilink2_${botId}.json`);
        const antiBot = readJSON(`${base}/antibot_${botId}.json`);
        const antiDemote = readJSON(`${base}/antidemote_${botId}.json`);
        const autoKickBot = readJSON(`${base}/autokickbot_${botId}.json`);

        const welcomeDB = readJSON(`${base}/welcome.json`);
        const welcomeSettings = welcomeDB.bots?.[botId] || {
          allOff: false,
          groups: {}
        };

        const welcomeEnabled =
          typeof welcomeSettings.groups?.[group] === 'boolean'
            ? welcomeSettings.groups[group]
            : welcomeSettings.allOff !== true;

        lines.push(
          '│',
          '│ ɢʀᴏᴜᴘ sᴇᴛᴛɪɴɢs',
          `│ ᴀɴᴛɪʟɪɴᴋ : ${status(antiLink[group]?.enabled)}`,
          `│ ᴀɴᴛɪʟɪɴᴋ2 : ${status(antiLink2[group]?.enabled)}`,
          `│ ᴀɴᴛɪʙᴏᴛ : ${status(antiBot[group]?.enabled)}`,
          `│ ᴀɴᴛɪᴅᴇᴍᴏᴛᴇ : ${status(antiDemote[group]?.enabled)}`,
          `│ ᴀᴜᴛᴏᴋɪᴄᴋʙᴏᴛ : ${status(autoKickBot[group]?.enabled)}`,
          `│ ᴡᴇʟᴄᴏᴍᴇ : ${status(welcomeEnabled)}`
        );
      }

      lines.push('│', '╰────────────────');

      const caption = lines.join('\n');

      const contextInfo = {
        isForwarded: true,
        forwardingScore: 999,
        forwardedNewsletterMessageInfo: {
          newsletterJid: '120363414065055650@newsletter',
          newsletterName: 'sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ',
          serverMessageId: 145
        }
      };

      const image = await getSettingsImage();

      if (image) {
        return await sock.sendMessage(m.chat, {
          image,
          caption,
          contextInfo
        }, { quoted: m });
      }

      return await sock.sendMessage(m.chat, {
        text: caption,
        contextInfo
      }, { quoted: m });

    } catch (error) {
      console.error('[SETTINGS]', error);
      return sock.sendMessage(m.chat, {
        text: '❌ ᴄᴏᴜʟᴅ ɴᴏᴛ ʟᴏᴀᴅ ʙᴏᴛ sᴇᴛᴛɪɴɢs.'
      }, { quoted: m });
    }
  }
};
