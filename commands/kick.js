
function toSC(s) {
  const mp = {
    a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ',
    f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
    k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ',
    p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ',
    u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ',
    z: 'ᴢ'
  };

  return s.toLowerCase().split('').map(c => mp[c] || c).join('');
}

export default {
  name: "kick",
  aliases: ["remove"],

  execute: async (sock, m, args) => {
    if (!m.isGroup) {
      return await sock.sendMessage(
        m.chat,
        { text: `❌ ${toSC("group only")}` },
        { quoted: m }
      );
    }

    const meta = await sock.groupMetadata(m.chat);

    // Get the sender JID and match it against group participants.
    const senderJid = m.sender || m.key?.participant || m.participant;
    const senderNumber = senderJid?.split(':')[0];

    const senderParticipant = meta.participants.find(p => {
      const participantJid = p.id || p.jid;
      return participantJid === senderJid ||
        participantJid?.split(':')[0] === senderNumber;
    });

    const isAdmin = Boolean(senderParticipant?.admin);
    const isOwner = Boolean(m.isOwner);

    if (!isOwner && !isAdmin) {
      return await sock.sendMessage(
        m.chat,
        {
          text: ` ⛔ ${toSC("quantum clearance required, only admins are allowed to use this command")}`
        },
        { quoted: m }
      );
    }

    await sock.sendMessage(m.chat, {
      react: { text: "🦶", key: m.key }
    });

    const botJid = sock.user.id.split(':')[0] + '@s.whatsapp.net';

    let target = null;

    if (m.quoted) {
      target = m.quoted.sender;
    } else if (m.mentionedJid && m.mentionedJid[0]) {
      target = m.mentionedJid[0];
    } else if (args[0]) {
      const num = args[0].replace(/[^0-9]/g, '');
      if (num) target = num + '@s.whatsapp.net';
    }

    if (!target) {
      return await sock.sendMessage(
        m.chat,
        {
          text: `${toSC("usage")}:\n.kick @user\n${toSC("or reply")}\n\n> ${toSC("powered by storm cyber md")}`
        },
        { quoted: m }
      );
    }

    const normalizedTarget = target.split(':')[0];

    if (
      normalizedTarget === botJid.split(':')[0] ||
      target === sock.user.id
    ) {
      return await sock.sendMessage(
        m.chat,
        { text: `❌ ${toSC("cant kick bot")}` },
        { quoted: m }
      );
    }

    if (
      normalizedTarget === senderNumber ||
      target === senderJid
    ) {
      return await sock.sendMessage(
        m.chat,
        { text: `❌ ${toSC("cant kick yourself")}` },
        { quoted: m }
      );
    }

    const targetParticipant = meta.participants.find(p => {
      const participantJid = p.id || p.jid;
      return participantJid === target ||
        participantJid?.split(':')[0] === normalizedTarget.split('@')[0];
    });

    const isTargetAdmin = Boolean(targetParticipant?.admin);

    if (isTargetAdmin && !isOwner) {
      return await sock.sendMessage(
        m.chat,
        { text: `❌ ${toSC("cant kick admin, owner only")}` },
        { quoted: m }
      );
    }

    try {
      await sock.groupParticipantsUpdate(
        m.chat,
        [target],
        "remove"
      );

      await sock.sendMessage(m.chat, {
        text: `@${target.split('@')[0]} ${toSC("was kicked out of the group successfully")}\n\n> ${toSC("powered by storm cyber md")}`,
        mentions: [target]
      });
    } catch (e) {
      await sock.sendMessage(
        m.chat,
        { text: `❌ ${e.message}` },
        { quoted: m }
      );
    }
  }
};

