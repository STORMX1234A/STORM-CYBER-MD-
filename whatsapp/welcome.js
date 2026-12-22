import fs from 'fs';
import path from 'path';

function toSC(s) {
 const mp = {
  a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',
  i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',
  q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',
  y:'ʏ',z:'ᴢ'
 };
 return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
}

const FILE = path.join(process.cwd(), 'database', 'welcome.json');

const CHANNEL_JID = '120363414065055650@newsletter';
const CHANNEL_NAME = 'sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ';
const FALLBACK_IMAGE = 'https://files.catbox.moe/jtb63o.jpg';

function load() {
 if (!fs.existsSync(path.dirname(FILE))) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
 }

 if (!fs.existsSync(FILE)) return {};

 try {
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
 } catch {
  return {};
 }
}

function save(db) {
 fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
}

function normalizeBotId(value) {
 return String(value || '')
  .split(':')[0]
  .split('@')[0]
  .replace(/\D/g, '');
}

function getBotSettings(db, botId) {
 if (!db.bots) db.bots = {};

 if (!db.bots[botId]) {
  db.bots[botId] = {
   allOff: false,
   groups: {}
  };
 }

 if (!db.bots[botId].groups) {
  db.bots[botId].groups = {};
 }

 return db.bots[botId];
}

function getWelcomeEnabled(db, botId, groupId) {
 const settings = getBotSettings(db, botId);

 if (typeof settings.groups[groupId] === 'boolean') {
  return settings.groups[groupId];
 }

 return settings.allOff !== true;
}

const WELCOME_MESSAGES = [
 `hello @USER 👋

welcome to GROUP ✨

we are truly happy to have you here. feel at home, make new friends and enjoy every moment with us.

you are part of the family now. welcome aboard ❤️`,

 `hey @USER! 🌟

a warm welcome to GROUP!

we are glad you joined our community. bring your positive energy, meet amazing people and enjoy the vibes.

make yourself at home 💫`,

 `welcome @USER! 🎉

GROUP just got more amazing because you are here!

we hope you find great friends, good conversations and wonderful memories here.

stay kind and enjoy your time with us ❤️`,

 `hello and welcome @USER! 🥳

it is lovely to have you in GROUP.

feel free to join the conversations, share your ideas and be yourself.

we are happy to have you with us ✨`,

 `a big welcome to @USER! 💖

you are now part of GROUP.

may your time here be filled with friendship, laughter and positive moments.

settle in and enjoy the community 🌸`,

 `@USER has arrived! 🚀

welcome to GROUP!

we are excited to have you with us. let's keep this community friendly, active and full of good energy.

enjoy your stay 💫`,

 `special welcome to @USER! 🌺

we are glad you found your way to GROUP.

may you feel respected, included and at home here.

welcome to the family ❤️`,

 `hey @USER, welcome aboard! 👋

GROUP is happy to have you.

meet the members, share the good vibes and make great memories.

your presence matters. enjoy your stay ✨`
];

export function forwardedContext() {
 return {
  forwardingScore: 999,
  isForwarded: true,
  forwardedNewsletterMessageInfo: {
   newsletterJid: CHANNEL_JID,
   newsletterName: CHANNEL_NAME,
   serverMessageId: 1
  }
 };
}

async function downloadImage(url) {
 const response = await fetch(url, {
  signal: AbortSignal.timeout(12000)
 });

 if (!response.ok) {
  throw new Error(`image download failed: ${response.status}`);
 }

 const buffer = Buffer.from(await response.arrayBuffer());

 if (!buffer.length) {
  throw new Error('empty image');
 }

 return buffer;
}

export async function getWelcomeImage(sock, userJid) {
 let profileUrl = null;

 try {
  profileUrl = await sock.profilePictureUrl(userJid, 'image');
 } catch {
  // No profile picture: use the fallback image.
 }

 if (profileUrl) {
  // If a profile URL exists but downloading it fails,
  // return null so the welcome is sent text-only.
  try {
   return await downloadImage(profileUrl);
  } catch {
   return null;
  }
 }

 // No profile picture: use the Catbox fallback.
 try {
  return await downloadImage(FALLBACK_IMAGE);
 } catch {
  return null;
 }
}

export async function handleWelcomeGoodbye(sock, anu, botId) {
 try {
  const { id, participants, action } = anu;
  console.log('[WELCOME DEBUG] Event received:', {
    action,
    participants: participants?.length,
    bot: normalizeBotId(botId || sock.user?.id)
  });

  if (!id?.endsWith('@g.us')) return;
  if (!Array.isArray(participants) || participants.length === 0) return;
  if (action !== 'add') return;

  const currentBotId = normalizeBotId(botId || sock.user?.id);

  if (!currentBotId) {
   console.log('welcome skipped: bot identity unavailable');
   return;
  }

  const db = load();

  const enabled = getWelcomeEnabled(db, currentBotId, id);
  console.log('[WELCOME DEBUG] Welcome enabled:', enabled);
  if (!enabled) return;

  let meta;

  try {
   meta = await sock.groupMetadata(id);
  } catch {
   meta = { subject: 'this group', participants: [] };
  }

  const groupName = meta.subject || 'this group';

  for (const user of participants) {
   const userJid = typeof user === 'string'
    ? user
    : user?.id || user?.jid || user?.phoneNumber;

   if (typeof userJid !== 'string' || !userJid.includes('@')) {
    console.log('[WELCOME] Invalid participant:', user);
    continue;
   }

   const number = userJid.split('@')[0];

   const selected = WELCOME_MESSAGES[
    Math.floor(Math.random() * WELCOME_MESSAGES.length)
   ];

   const message = toSC(
    selected
     .replaceAll('GROUP', groupName)
     .replaceAll('@USER', `@${number}`)
   );

   const contextInfo = {
    ...forwardedContext(),
    mentionedJid: [userJid]
   };

   const image = await getWelcomeImage(sock, userJid);

   if (image) {
    try {
     await sock.sendMessage(id, {
      image,
      caption: message,
      contextInfo
     });
     continue;
    } catch (error) {
     console.log('welcome image send failed:', error.message);
    }
   }

   await sock.sendMessage(id, {
    text: message,
    contextInfo
   });
  }
 } catch (error) {
  console.log('welcome error:', error.message);
 }
}

export default { handleWelcomeGoodbye };
