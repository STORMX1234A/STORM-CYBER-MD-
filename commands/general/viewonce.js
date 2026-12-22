/**
 * ViewOnce Command - Reveal view-once messages
 */
import * as VO from '../../utils/viewOnce.js';

const { unwrapViewOnce, logNoKey, getViewOnceMedia } = VO;
const NO_KEY_TEXT = VO.NO_KEY_TEXT || '❌ Could not get media key for this view-once. It may have already been opened / expired.';

export default {
  name: 'viewonce',
  aliases: ['vv', 'readvo', 'readviewonce'],
  category: 'general',
  description: 'Reveal view-once messages (images/videos/audio)',
  usage: '.viewonce (reply to view-once message)',
  async execute(sock, msg, args) {
    try {
      const chatId = msg.key.remoteJid;
      const ctx = msg.message?.extendedTextMessage?.contextInfo
        || msg.message?.imageMessage?.contextInfo
        || msg.message?.videoMessage?.contextInfo
        || msg.message?.buttonsResponseMessage?.contextInfo
        || msg.message?.listResponseMessage?.contextInfo;

      if (!ctx?.quotedMessage || !ctx?.stanzaId) {
        return await sock.sendMessage(chatId, { text: '🗑️ Reply to a *view-once* message to reveal it.' }, { quoted: msg });
      }

      const quotedMsg = ctx.quotedMessage;
      const hasViewOnce =
        !!quotedMsg.viewOnceMessageV2 ||
        !!quotedMsg.viewOnceMessageV2Extension ||
        !!quotedMsg.viewOnceMessage ||
        !!quotedMsg.viewOnce ||
        !!quotedMsg?.imageMessage?.viewOnce ||
        !!quotedMsg?.videoMessage?.viewOnce ||
        !!quotedMsg?.audioMessage?.viewOnce;

      if (!hasViewOnce) {
        return await sock.sendMessage(chatId, { text: '❌ This is not a view-once message!' }, { quoted: msg });
      }

      const { actualMsg, mtype: quotedType } = unwrapViewOnce(quotedMsg);
      ctx._chatId = chatId; ctx._remoteJid = chatId; const got = await getViewOnceMedia(ctx, actualMsg, quotedType);
      if (!got && !quotedType) {
        return await sock.sendMessage(chatId, { text: '❌ Unsupported view-once message type.' }, { quoted: msg });
      }
      if (!got) {
        logNoKey('vv', msg, ctx, actualMsg[`${quotedType}Message`]);
        return await sock.sendMessage(chatId, { text: NO_KEY_TEXT }, { quoted: msg });
      }

      const { buffer, mtype, caption } = got;
      if (/video/.test(mtype)) {
        await sock.sendMessage(chatId, { video: buffer, caption, mimetype: 'video/mp4' }, { quoted: msg });
      } else if (/image/.test(mtype)) {
        await sock.sendMessage(chatId, { image: buffer, caption, mimetype: 'image/jpeg' }, { quoted: msg });
      } else if (/audio/.test(mtype)) {
        await sock.sendMessage(chatId, { audio: buffer, ptt: true, mimetype: 'audio/ogg; codecs=opus' }, { quoted: msg });
      }
    } catch (error) {
      console.error('Error in viewonce command:', error);
      await sock.sendMessage(msg.key.remoteJid, { text: '❌ Error processing view-once message: ' + (error.message || 'Unknown error') }, { quoted: msg });
    }
  }
};
