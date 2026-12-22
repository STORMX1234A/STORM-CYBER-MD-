import fs from 'fs';
import path from 'path';
import config from '../config.js';
import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';

const socketData = new WeakMap();
const DIR = './database';

function digits(value) {
  return String(value || '')
    .split(':')[0]
    .replace(/\D/g, '');
}

function normalize(value) {
  return String(value || '').split(':')[0].toLowerCase();
}

function addIdentity(set, value) {
  if (!value) return;

  const jid = normalize(value);
  set.add(jid);

  const number = digits(jid);
  if (number) set.add(number);
}

function loadSettings(botId) {
  try {
    const file = path.join(DIR, `antigroupstatus_${botId}.json`);

    if (!fs.existsSync(file)) return {};

    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

export async function handleAntiGroupStatus(
  sock,
  msg,
  eventType,
  isSubBotSession
) {
  try {
    if (eventType !== 'notify') return false;
    if (msg?.key?.remoteJid !== 'status@broadcast') return false;
    if (msg.key?.fromMe) return false;

    const author =
      msg.key?.participant ||
      msg.participant;

    if (!author) return false;

    const botId = digits(sock.user?.id);
    const ownerNumber = digits(config.OWNER_NUMBER);

    if (!botId || !ownerNumber) return false;

    const settings = loadSettings(botId);

    const enabledGroups = Object.entries(settings)
      .filter(([, value]) => value?.enabled === true)
      .map(([groupJid]) => groupJid);

    if (!enabledGroups.length) return false;

    let data = socketData.get(sock);

    if (!data) {
      data = {
        groups: {},
        loadedAt: 0,
        notified: new Set()
      };

      socketData.set(sock, data);
    }

    // Refresh group membership every two minutes.
    if (Date.now() - data.loadedAt > 120000) {
      if (typeof sock.groupFetchAllParticipating !== 'function') {
        return false;
      }

      const groups = await sock.groupFetchAllParticipating();

      data.groups = {};

      for (const [groupJid, group] of Object.entries(groups || {})) {
        const members = new Set();

        for (const participant of group.participants || []) {
          addIdentity(members, participant.id);
          addIdentity(members, participant.phoneNumber);
          addIdentity(members, participant.lid);
        }

        data.groups[groupJid] = members;
      }

      data.loadedAt = Date.now();
    }

    const authorIdentities = new Set();
    addIdentity(authorIdentities, author);

    const belongsToEnabledGroup = enabledGroups.some(groupJid => {
      const members = data.groups[groupJid];

      if (!members) return false;

      for (const identity of authorIdentities) {
        if (members.has(identity)) return true;
      }

      return false;
    });

    if (!belongsToEnabledGroup) return false;

    const messageId = msg.key?.id;
    if (!messageId) return false;

    if (data.notified.has(messageId)) return true;

    data.notified.add(messageId);

    if (data.notified.size > 500) {
      const oldest = data.notified.values().next().value;
      data.notified.delete(oldest);
    }

    const authorNumber = digits(author);
    const authorJid = normalize(author);
    const type = Object.keys(msg.message || {})[0] || 'status update';

    await sock.sendMessage(`${ownerNumber}@s.whatsapp.net`, {
      text:
        '⚠️ ᴀɴᴛɪɢʀᴏᴜᴘsᴛᴀᴛᴜs ᴅᴇᴛᴇᴄᴛɪᴏɴ\n\n' +
        'ᴀ ᴡʜᴀᴛsᴀᴘᴘ sᴛᴀᴛᴜs ᴡᴀs ᴘᴏsᴛᴇᴅ ʙʏ ᴀ ᴍᴇᴍʙᴇʀ ᴏғ ᴀɴ ᴇɴᴀʙʟᴇᴅ ɢʀᴏᴜᴘ.\n' +
        `ᴀᴜᴛʜᴏʀ: ${authorNumber || authorJid}\n` +
        `ᴛʏᴘᴇ: ${type}\n\n` +
        'ᴛʜɪs ɪs ᴀ ɴᴏᴛɪғɪᴄᴀᴛɪᴏɴ ᴏɴʟʏ.'
    });

    return true;

  } catch (error) {
    console.error('[ᴀɴᴛɪɢʀᴏᴜᴘsᴛᴀᴛᴜs]', error.message);
    return false;
  }
}


const handledGroupStatuses = new WeakMap();

export async function handleGroupStatusModeration(sock, msg, eventType) {
  try {
    if (eventType !== 'notify') return false;

    const groupJid = msg?.key?.remoteJid;

    if (!groupJid?.endsWith('@g.us') || msg.key?.fromMe) {
      return false;
    }

    const envelope =
      msg.message?.groupStatusMessageV2 ||
      msg.message?.groupStatusMessage;

    const innerMessage = envelope?.message;

    if (!innerMessage) return false;

    const statusPart = Object.values(innerMessage).find(
      item =>
        item &&
        typeof item === 'object' &&
        item.contextInfo?.isGroupStatus === true
    );

    const contextInfo = statusPart?.contextInfo;

    if (!contextInfo) return false;

    const attribution = contextInfo.statusAttributions?.find(
      item => item?.groupStatus?.authorJid
    );

    const authorJid = attribution?.groupStatus?.authorJid;
    const messageId = msg.key?.id;
    const botId = digits(sock.user?.id);

    if (!authorJid || !messageId || !botId || !sock.user?.id) {
      return false;
    }

    const setting = loadSettings(botId)[groupJid];

    if (setting?.enabled !== true || setting?.mode !== 'delete') {
      return false;
    }

    if (typeof sock.groupMetadata !== 'function') return false;

    const metadata = await sock.groupMetadata(groupJid);

    const myJids = [
      sock.user?.id,
      sock.user?.lid
    ].filter(Boolean).map(normalize);

    const botIds = [sock.user?.id, sock.user?.lid].filter(Boolean);

    console.log('[ANTIGROUPSTATUS ID CHECK]', JSON.stringify({
      botIdTypes: botIds.map(value =>
        value.endsWith('@lid') ? 'lid' :
        value.endsWith('@s.whatsapp.net') ? 'phone-jid' : 'other'
      ),
      participants: (metadata.participants || []).map(participant => {
        const ids = [
          participant.id,
          participant.phoneNumber,
          participant.lid
        ].filter(Boolean);

        return {
          idType: participant.id?.endsWith('@lid') ? 'lid' :
            participant.id?.endsWith('@s.whatsapp.net') ? 'phone-jid' : 'other',
          phoneType: participant.phoneNumber ? 'present' : 'missing',
          lidType: participant.lid ? 'present' : 'missing',
          admin: participant.admin || null,
          exactBotMatch: ids.some(id =>
            botIds.some(botId => normalize(id) === normalize(botId))
          ),
          numberMatch: ids.some(id =>
            digits(id) && botIds.some(botId =>
              digits(id) === digits(botId)
            )
          )
        };
      })
    }, null, 2));

    const botPhoneJid = [sock.user?.id, sock.user?.lid]
      .find(jid => jid?.endsWith('@s.whatsapp.net'));

    const botLid = [sock.user?.lid, sock.user?.id]
      .find(jid => jid?.endsWith('@lid'));

    const botParticipant = (metadata.participants || []).find(participant => {
      const participantLid = [participant.id, participant.lid]
        .filter(Boolean)
        .some(jid => botLid && normalize(jid) === normalize(botLid));

      const participantPhone = participant.phoneNumber ||
        (participant.id?.endsWith('@s.whatsapp.net') ? participant.id : null);

      const participantPhoneMatches = Boolean(
        botPhoneJid &&
        participantPhone &&
        digits(participantPhone) === digits(botPhoneJid)
      );

      return participantLid || participantPhoneMatches;
    });

    if (
      !botParticipant ||
      !['admin', 'superadmin'].includes(
        String(botParticipant.admin || '').toLowerCase()
      )
    ) {
      console.warn('[ANTIGROUPSTATUS] Revoke skipped: bot admin not confirmed.');
      return false;
    }

    let handled = handledGroupStatuses.get(sock);

    if (!handled) {
      handled = new Set();
      handledGroupStatuses.set(sock, handled);
    }

    const uniqueId = `${groupJid}:${messageId}`;

    if (handled.has(uniqueId)) return true;

    handled.add(uniqueId);

    const revoke = {
      protocolMessage: {
        key: {
          remoteJid: groupJid,
          id: messageId,
          fromMe: false,
          participant: authorJid
        },
        type: proto.Message.ProtocolMessage.Type.REVOKE
      }
    };

    const revokeMessage = generateWAMessageFromContent(
      groupJid,
      revoke,
      { userJid: sock.user.id }
    );

    await sock.relayMessage(
      groupJid,
      revokeMessage.message,
      {
        messageId: revokeMessage.key.id,
        additionalAttributes: { edit: '8' },
        additionalNodes: [{
          tag: 'meta',
          attrs: {
            is_group_status: 'true',
            origin: 'group_status'
          }
        }]
      }
    );

    console.log('[ANTIGROUPSTATUS] Revoke request relayed.');

    return true;
  } catch (error) {
    console.error('[ANTIGROUPSTATUS REVOKE]', error.message);
    return false;
  }
}
