import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
let checking = false;

function toSmallCaps(value) {
  const map = {
    a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',
    i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',
    q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',
    y:'ʏ',z:'ᴢ'
  };
  return String(value).toLowerCase().split('').map(c => map[c] || c).join('');
}

async function checkUpdates(sock, m) {
  const chat = m.chat || m.key?.remoteJid;

  if (!(m.isOwner || m.isSubBotOwner || m.isDevOwner)) {
    return sock.sendMessage(chat, {
      text: toSmallCaps('restricted - owner only')
    }, { quoted: m });
  }

  if (checking) {
    return sock.sendMessage(chat, {
      text: toSmallCaps('an update check is already running. please wait.')
    }, { quoted: m });
  }

  checking = true;

  try {
    await sock.sendMessage(chat, {
      text: toSmallCaps('checking github for new updates... please wait.')
    }, { quoted: m });

    const options = {
      cwd: process.cwd(),
      timeout: 60000,
      maxBuffer: 1024 * 1024,
      windowsHide: true
    };

    await run('git', [
      'fetch', '--quiet', '--no-tags',
      'origin', 'main:refs/remotes/origin/main'
    ], options);

    const { stdout } = await run('git', [
      'rev-list', '--count', 'HEAD..origin/main'
    ], options);

    const count = Number(stdout.trim());

    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error('Invalid update count');
    }

    const message = count === 0
      ? `╭━━━〔 ${toSmallCaps('update check')} 〕
┃ ${toSmallCaps('status: up to date')}
┃ ${toSmallCaps('new updates: 0')}
┃
┃ ${toSmallCaps('no new updates are available.')}
╰━━━━━━━━━━━━━━━╯`
      : `╭━━━〔 ${toSmallCaps('update check')} 〕
┃ ${toSmallCaps('status: updates available')}
┃ ${toSmallCaps(`new updates: ${count}`)}
┃
┃ ${toSmallCaps('please wait for a safe restart.')}
┃ ${toSmallCaps('no files have been changed.')}
╰━━━━━━━━━━━━━━━╯`;

    await sock.sendMessage(chat, {
      text: message
    }, { quoted: m });

  } catch {
    await sock.sendMessage(chat, {
      text: toSmallCaps(
        'update check failed. no project files were changed. please try again later.'
      )
    }, { quoted: m });
  } finally {
    checking = false;
  }
}

export default {
  name: 'update',
  alias: ['upgrade'],
  description: 'Safely check GitHub for updates without installing them',
  execute: checkUpdates
};
