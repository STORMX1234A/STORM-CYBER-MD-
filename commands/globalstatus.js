function toSC(s) {
  const mp = {
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',
    h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',
    o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',
    v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'
  };

  return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
}

export default {
  name: 'globalstatus',
  aliases: ['poststatus', 'mystatus', 'global', 'broadcast'],

  execute: async (sock, m, args) => {
    try {
      if (!m.isOwner && !m.isSubBotOwner) {
        return await sock.sendMessage(
          m.chat,
          { text: `🔐 ${toSC('owner only')}` },
          { quoted: m }
        );
      }

      const testMode = args?.[0] === '--test';
      const messageArgs = testMode ? args.slice(1) : args;

      const text = messageArgs.join(' ') || m.quoted?.text || '';

      const q =
        m.quoted?.message ||
        m.message?.extendedTextMessage?.contextInfo?.quotedMessage;

      const isImage = !!(
        m.message?.imageMessage || q?.imageMessage
      );

      const isVideo = !!(
        m.message?.videoMessage || q?.videoMessage
      );

      if (!text && !isImage && !isVideo) {
        return await sock.sendMessage(
          m.chat,
          {
            text:
              `${toSC('usage')}:\n` +
              `.globalstatus hello\n` +
              `.globalstatus --test hello\n` +
              `.globalstatus --test (reply to media)`
          },
          { quoted: m }
        );
      }

      let buffer = null;

      if (isImage || isVideo) {
        if (typeof sock.waUploadToServer !== 'function') {
          throw new Error('Baileys media uploader is unavailable');
        }

        const { downloadMediaMessage } =
          await import('@whiskeysockets/baileys');

        let target =
          m.message?.imageMessage || m.message?.videoMessage
            ? m
            : m.quoted;

        if (
          !target &&
          m.message?.extendedTextMessage?.contextInfo?.quotedMessage
        ) {
          const ctx = m.message.extendedTextMessage.contextInfo;

          target = {
            key: {
              remoteJid: m.chat,
              id: ctx.stanzaId,
              participant: ctx.participant
            },
            message: ctx.quotedMessage
          };
        }

        if (!target) {
          throw new Error('Could not locate the media message');
        }

        buffer = await downloadMediaMessage(
          target,
          'buffer',
          {},
          {
            logger: sock.logger,
            reuploadRequest: sock.updateMediaMessage
          }
        );

        buffer = Buffer.from(buffer);
      }

      const {
        generateWAMessageContent,
        generateWAMessageFromContent
      } = await import('@whiskeysockets/baileys');

      const contentOptions = {
        upload: sock.waUploadToServer,
        logger: sock.logger || console,
        getUrlInfo: async () => undefined
      };

      let innerMessage;

      if (isImage) {
        innerMessage = await generateWAMessageContent(
          { image: buffer, caption: text },
          contentOptions
        );
      } else if (isVideo) {
        innerMessage = await generateWAMessageContent(
          { video: buffer, caption: text, mimetype: 'video/mp4' },
          contentOptions
        );
      } else {
        innerMessage = await generateWAMessageContent(
          { text },
          contentOptions
        );
      }

      const all = await sock.groupFetchAllParticipating();
      let groups = Object.values(all || {});

      if (!groups.length) {
        return await sock.sendMessage(
          m.chat,
          { text: `❌ ${toSC('no groups found')}` },
          { quoted: m }
        );
      }

      if (testMode) {
        groups = groups.slice(0, 1);
      }

      let sent = 0;
      let failed = 0;

      for (const g of groups) {
        try {
          const outer = generateWAMessageFromContent(
            g.id,
            {
              groupStatusMessageV2: {
                message: innerMessage
              }
            },
            {
              userJid: sock.user?.id
            }
          );

          await sock.relayMessage(
            g.id,
            outer.message,
            {
              messageId: outer.key.id,
              additionalNodes: [
                {
                  tag: 'meta',
                  attrs: {
                    is_group_status: 'true',
                    origin: 'group_status'
                  }
                }
              ]
            }
          );

          sent++;
          console.log('[GROUP STATUS SENT]', g.subject || g.id);

          await new Promise(resolve => setTimeout(resolve, 1500));

        } catch (err) {
          failed++;
          console.log(
            '[GROUP STATUS FAILED]',
            g.id,
            err?.message || err
          );
        }
      }

      const resultText = testMode
        ? 'test request sent to one group'
        : 'group status requests sent';

      return await sock.sendMessage(
        m.chat,
        {
          text:
            `📡 ${toSC(resultText)}\n` +
            `${toSC('groups')}: ${sent}/${groups.length}\n` +
            `${toSC('failed')}: ${failed}\n\n` +
            `${toSC('check the group info status section to verify')}`
        },
        { quoted: m }
      );

    } catch (err) {
      console.log('[GLOBAL STATUS ERROR]', err);

      return await sock.sendMessage(
        m.chat,
        {
          text: `❌ ${toSC('global status error')}\n${err.message}`
        },
        { quoted: m }
      );
    }
  }
};
