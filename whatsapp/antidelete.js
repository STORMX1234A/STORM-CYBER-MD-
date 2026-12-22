import fs from 'fs';
import path from 'path';
import { downloadMediaMessage } from '@whiskeysockets/baileys';

const DIR = './database';
const MAX_CACHE = 500;

function cleanNumber(value) {
  return String(value || '').replace(/\D/g, '');
}

function getFile(botId) {
  return path.join(DIR, `antidelete_${cleanNumber(botId)}.json`);
}

function loadSettings(botId) {
  try {
    const file = getFile(botId);
    if (!fs.existsSync(file)) return {};
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

function unwrap(message) {
  let current = message;

  for (let i = 0; i < 5 && current; i++) {
    const next =
      current.ephemeralMessage?.message ||
      current.viewOnceMessage?.message ||
      current.viewOnceMessageV2?.message ||
      current.documentWithCaptionMessage?.message;

    if (!next) break;
    current = next;
  }

  return current;
}

function getText(message) {
  const m = unwrap(message) || {};

  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    ''
  );
}

function isGroup(jid) {
  return typeof jid === 'string' && jid.endsWith('@g.us');
}

function normalJid(value) {
  return String(value || '').toLowerCase().split(':')[0];
}

async function isGroupAdmin(sock, groupJid, senderJid) {
  try {
    const metadata = await sock.groupMetadata(groupJid);
    const sender = normalJid(senderJid);

    const participant = metadata.participants?.find(p =>
      [
        p.id,
        p.jid,
        p.lid
      ].some(id => normalJid(id) === sender)
    );

    return Boolean(
      participant?.admin === 'admin' ||
      participant?.admin === 'superadmin'
    );
  } catch {
    return null;
  }
}

export async function saveMessageCache(
  msg,
  remoteJid,
  sender,
  msgCache,
  sock
) {
  try {
    if (!msgCache || !msg?.key?.id || !isGroup(remoteJid)) return;

    const message = unwrap(msg.message);
    if (!message || message.protocolMessage) return;

    const type = Object.keys(message)[0];
    if (!type) return;

    msgCache.set(msg.key.id, {
      id: msg.key.id,
      chat: remoteJid,
      sender,
      type,
      text: getText(message),
      message,
      time: Date.now()
    });

    while (msgCache.size > MAX_CACHE) {
      msgCache.delete(msgCache.keys().next().value);
    }
  } catch (error) {
    console.error('[ANTIDELETE CACHE]', error.message);
  }
}

async function makeRestoredMessage(sock, cached, target, label) {
  const message = cached.message || {};
  const text = cached.text || '';
  const prefix = `${label}\n`;

  const mediaTypes = [
    'imageMessage',
    'videoMessage',
    'documentMessage',
    'audioMessage',
    'stickerMessage'
  ];

  const mediaType = mediaTypes.find(type => message[type]);

  if (!mediaType) {
    return sock.sendMessage(target, {
      text: `${prefix}${text || `[${cached.type}]`}`
    });
  }

  try {
    const fakeMessage = {
      key: {
        remoteJid: cached.chat,
        id: cached.id,
        participant: cached.sender
      },
      message
    };

    if (typeof sock.updateMediaMessage !== 'function') {
      throw new Error('Baileys updateMediaMessage is unavailable');
    }

    const buffer = await downloadMediaMessage(
      fakeMessage,
      'buffer',
      {},
      {
        logger: {
          info() {},
          error() {},
          warn() {},
          debug() {}
        },

        // Ask WhatsApp to re-upload media when required.
        reuploadRequest: async originalMessage => {
          return await sock.updateMediaMessage(originalMessage);
        }
      }
    );

    if (!buffer?.length) {
      throw new Error('Downloaded media is empty');
    }

    const media = message[mediaType];
    const caption = `${prefix}${text}`.trim();

    switch (mediaType) {
      case 'imageMessage':
        return await sock.sendMessage(target, {
          image: buffer,
          caption
        });

      case 'videoMessage':
        return await sock.sendMessage(target, {
          video: buffer,
          caption
        });

      case 'documentMessage':
        return await sock.sendMessage(target, {
          document: buffer,
          mimetype: media.mimetype || 'application/octet-stream',
          fileName: media.fileName || 'recovered-file',
          caption
        });

      case 'audioMessage':
        return await sock.sendMessage(target, {
          audio: buffer,
          mimetype: media.mimetype || 'audio/mpeg',
          ptt: Boolean(media.ptt)
        });

      case 'stickerMessage':
        return await sock.sendMessage(target, {
          sticker: buffer
        });
    }
  } catch (error) {
    console.error('[ANTIDELETE MEDIA]', error.message);

    await sock.sendMessage(target, {
      text:
        `${prefix}${text || `[${cached.type}]`}\n\n` +
        `Media recovery failed: ${error.message}`
    }).catch(() => {});
  }
}

export async function handleAntidelete(
  sock,
  msg,
  remoteJid,
  botIdNum,
  msgCache
) {
  try {
    const proto = msg.message?.protocolMessage;

    if (!proto || Number(proto.type) !== 0) return false;

    const deletedId = proto.key?.id;
    if (!deletedId || !msgCache) return true;
    if (!isGroup(remoteJid)) return true;

    const cached = msgCache.get(deletedId);
    if (!cached) return true;

    msgCache.delete(deletedId);

    const settings = loadSettings(botIdNum);
    const mode = settings[remoteJid]?.mode;

    if (!['inbox', 'same'].includes(mode)) return true;

    const deleter =
      msg.key.participant ||
      proto.key?.participant ||
      msg.key.remoteJid;

    const label =
      `🚨 ANTI-DELETE\n` +
      `Group: ${remoteJid}\n` +
      `Sender: ${cached.sender || 'Unknown'}\n` +
      `Deleted by: ${deleter}\n` +
      `Original message:`;

    if (mode === 'inbox') {
      const botNumber = cleanNumber(botIdNum);
      if (!botNumber) return true;

      const ownPrivateChat = `${botNumber}@s.whatsapp.net`;

      await makeRestoredMessage(
        sock,
        cached,
        ownPrivateChat,
        label
      );

      return true;
    }

    if (mode === 'same') {
      const adminStatus = await isGroupAdmin(
        sock,
        remoteJid,
        deleter
      );

      // Do not restore admin deletions.
      // If admin status cannot be checked, stay quiet.
      if (adminStatus !== false) return true;

      await makeRestoredMessage(
        sock,
        cached,
        remoteJid,
        label
      );

      return true;
    }

    return true;
  } catch (error) {
    console.error('[ANTIDELETE]', error.message);
    return true;
  }
}

export default {
  saveMessageCache,
  handleAntidelete
};
