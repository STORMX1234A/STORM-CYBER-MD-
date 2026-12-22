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
 const temporary = `${FILE}.${process.pid}.${Date.now()}.tmp`;
 try {
  fs.writeFileSync(temporary, JSON.stringify(db, null, 2), { flag: 'wx' });
  fs.renameSync(temporary, FILE);
 } catch (error) {
  try { fs.rmSync(temporary, { force: true }); } catch {}
  throw error;
 }
}

function getBotId(sock) {
 return String(sock.user?.id || '')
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

function isEnabled(settings, groupId) {
 if (typeof settings.groups[groupId] === 'boolean') {
  return settings.groups[groupId];
 }

 return settings.allOff !== true;
}

export default {
 name: 'welcome',
 aliases: ['wel'],

 execute: async (sock, m, args) => {
  if (!m.isGroup) {
   return sock.sendMessage(m.chat, {
    text: `❌ ${toSC('group only')}`
   }, { quoted: m });
  }

  let meta;

  try {
   meta = await sock.groupMetadata(m.chat);
  } catch {
   return sock.sendMessage(m.chat, {
    text: `❌ ${toSC('could not load group information')}`
   }, { quoted: m });
  }

  const sender = meta.participants.find(p =>
   p.id === m.sender ||
   p.jid === m.sender ||
   p.id?.split(':')[0] === m.sender?.split(':')[0]
  );

  const isAdmin = Boolean(sender?.admin);

  if (!m.isOwner && !isAdmin) {
   return sock.sendMessage(m.chat, {
    text: `⛔ ${toSC('only group admins and the bot owner can use this command')}`
   }, { quoted: m });
  }

  const botId = getBotId(sock);

  if (!botId) {
   return sock.sendMessage(m.chat, {
    text: `❌ ${toSC('could not identify this bot session')}`
   }, { quoted: m });
  }

  const action = (args[0] || '').toLowerCase();
  const option = (args[1] || '').toLowerCase();

  const db = load();
  const settings = getBotSettings(db, botId);

  // Disable Welcome in this bot's every group.
  if (action === 'off' && option === 'all') {
   settings.allOff = true;
   settings.groups = {};
   save(db);

   await sock.sendMessage(m.chat, {
    react: { text: '✅', key: m.key }
   });

   return sock.sendMessage(m.chat, {
    text: `❌ ${toSC('welcome disabled in all groups for this bot')}\n\n> ${toSC('use welcome lock on to enable it in this group only')}\n\n> ${toSC('powered by storm cyber md')}`
   }, { quoted: m });
  }

  // Re-enable Welcome in every group for this bot.
  if (action === 'on' && option === 'all') {
   settings.allOff = false;
   settings.groups = {};
   save(db);

   await sock.sendMessage(m.chat, {
    react: { text: '✅', key: m.key }
   });

   return sock.sendMessage(m.chat, {
    text: `✅ ${toSC('welcome enabled in all groups for this bot')}\n\n> ${toSC('powered by storm cyber md')}`
   }, { quoted: m });
  }

  // Enable Welcome only in this group.
  if (
   (action === 'lock' && option === 'on') ||
   action === 'on' ||
   action === 'enable'
  ) {
   settings.groups[m.chat] = true;
   save(db);

   await sock.sendMessage(m.chat, {
    react: { text: '✅', key: m.key }
   });

   return sock.sendMessage(m.chat, {
    text: `✅ ${toSC('welcome enabled')}\n\n> ${toSC('use welcome lock on to enable it here only')}\n\n> ${toSC('powered by storm cyber md')}`
   }, { quoted: m });
  }

  // Disable Welcome only in this group.
  if (action === 'off' || action === 'disable') {
   settings.groups[m.chat] = false;
   save(db);

   await sock.sendMessage(m.chat, {
    react: { text: '✅', key: m.key }
   });

   return sock.sendMessage(m.chat, {
    text: `❌ ${toSC('welcome disabled for this group')}\n\n> ${toSC('you can use welcome off all to disable the feature in every group')}\n\n> ${toSC('powered by storm cyber md')}`
   }, { quoted: m });
  }

  save(db);

  const status = isEnabled(settings, m.chat) ? 'on' : 'off';

  return sock.sendMessage(m.chat, {
   text: `${toSC(`hey @${m.sender.split('@')[0]}`)}\n\n${toSC(`welcome is ${status} in this group`)}\n\n${toSC('use: welcome off / welcome lock on')}\n${toSC('use: welcome off all / welcome on all')}\n\n> ${toSC('powered by storm cyber md')}`,
   mentions: [m.sender]
  }, { quoted: m });
 }
};
