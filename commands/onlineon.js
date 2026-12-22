import { restoreOnlinePrivacy } from '../whatsapp/onlinePrivacy.js';

export default {
    name: 'onlineon',
    aliases: [],
    description: 'Restore previous WhatsApp Online and Last Seen privacy',
    execute: async (sock, m) => {
        if (!m.isOwner) {
            return sock.sendMessage(m.chat, {
                text: '⛔ ᴏɴʟʏ ᴛʜᴇ ʙᴏᴛ ᴏᴡɴᴇʀ ᴄᴀɴ ᴜsᴇ ᴛʜɪs ᴄᴏᴍᴍᴀɴᴅ.'
            }, { quoted: m });
        }

        try {
            const result = await restoreOnlinePrivacy(sock);
            return sock.sendMessage(m.chat, { text: result }, { quoted: m });
        } catch (error) {
            return sock.sendMessage(m.chat, {
                text: `❌ ${error.message}`
            }, { quoted: m });
        }
    }
};
