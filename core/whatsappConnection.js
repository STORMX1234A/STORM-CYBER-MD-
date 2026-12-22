import fs from 'fs';
import path from 'path';
import { createMessageHandler } from './messageHandler.js';
import { rl, ask, R, B, C, G, Y, Rd } from './terminal.js';
import { delay } from './helpers.js';
import { setupChannelAutomation } from '../system/channelAutomation.js';
import { setupChannelFollow } from '../system/channelFollow.js';
import { handleWelcomeGoodbye } from '../whatsapp/welcome.js';
import goodbyeCommand from '../commands/goodbye.js';
import { handleAutokick } from '../whatsapp/autokick.js';
import { handleAntipromote } from '../whatsapp/antipromote.js';
import { handleAntidemote } from '../whatsapp/antidemote.js';
import { restoreAutoActions } from '../whatsapp/automute.js';
import { restoreGroupLocks } from '../whatsapp/grouplock.js';
import { fetchLatestBaileysVersion, DisconnectReason } from '@whiskeysockets/baileys';
import { stormWrap } from './stormStyle.js';
import { createWhatsAppSocket } from './whatsappEngine.js';

function toSC(t) {
  const m = { a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ғ', g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ', m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ', s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x', y:'ʏ', z:'ᴢ' };
  return String(t).toLowerCase().split('').map(c => m[c] || c).join('');
}

export function createWhatsAppConnection({ startAllSubBots }) {
  let mainRetries = 0;
  let mainReconnectTimer = null;
  let mainSocket = null;
  let mainSocketStarting = false;

  async function startWhatsApp() {
    if (mainSocketStarting || mainSocket) {
      console.log(toSC('[main whatsapp] duplicate start skipped'));
      return;
    }
    console.log(C + B + '\n █ ' + toSC('storm cyber md - whatsapp bot') + ' █\n' + R);

    let sock, state;
    mainSocketStarting = true;
    try {
      const { version } = await fetchLatestBaileysVersion();
      const created = await createWhatsAppSocket({
        sessionDir: './src/database/session',
        version,
        browser: ['Ubuntu', 'Chrome', '20.0.04'],
        socketOptions: {
          printQRInTerminal: false,
          syncFullHistory: false,
          markOnlineOnConnect: false,
          connectTimeoutMs: 60000,
          keepAliveIntervalMs: 15000,
          defaultQueryTimeoutMs: 60000
        }
      });
      sock = created.sock;
      state = created.state;
      mainSocket = sock;
    } finally { mainSocketStarting = false; }

    stormWrap(sock);

    sock.ev.on('connection.update', (update) => {
      if (mainSocket !== sock) return;
      if (update.connection === 'open') {
        mainRetries = 0;
        global.mainBotNum = String(sock.user?.id || '').split(':')[0].replace(/\D/g, '');
        global.mainBotConnected = Boolean(global.mainBotNum);
        if (mainReconnectTimer) { clearTimeout(mainReconnectTimer); mainReconnectTimer = null; }
        console.log(G + B + '\n✅ ' + toSC('whatsapp bot connected!') + '\n' + R);
        console.log(toSC('[main bot account]'), sock.user?.id);
        void setupChannelFollow(sock);
        void setupChannelAutomation(sock);
        try { rl.close(); } catch (e) { console.log(toSC('readline close error:'), e.message); }
        try {
          const botId = sock.user.id.split(':')[0];
          restoreAutoActions(sock, botId);
          restoreGroupLocks(sock, botId).catch(e => console.log(toSC('main restoregrouplocks error:'), e.message));
        } catch (e) { console.log(toSC('main restoreautoactions error:'), e.message); }
      }
      if (update.connection === 'close') {
        mainSocket = null;
        global.mainBotConnected = false;
        const statusCode = update.lastDisconnect?.error?.output?.statusCode;
        const isLoggedOut = statusCode === DisconnectReason.loggedOut || statusCode === 401;
        console.log(Rd + `${toSC('whatsapp closed code:')}${statusCode} ${toSC('loggedout:')}${isLoggedOut} ${toSC('retries:')}${mainRetries}` + R);
        if (isLoggedOut) {
          console.log(Rd + toSC('main session logged out. preparing fresh main pairing.') + R);

          if (mainReconnectTimer) clearTimeout(mainReconnectTimer);

          mainReconnectTimer = setTimeout(() => {
            try {
              const sessionDir = path.resolve('./src/database/session');
              const backupRoot = path.resolve('./session-backups');
              const backupDir = path.join(backupRoot, `main-logged-out-${Date.now()}`);

              fs.mkdirSync(backupRoot, { recursive: true });

              if (fs.existsSync(sessionDir)) {
                fs.renameSync(sessionDir, backupDir);
              }

              fs.mkdirSync(sessionDir, { recursive: true });

              console.log(G + toSC('old main session backed up: ') + backupDir + R);
              console.log(C + toSC('starting fresh main whatsapp pairing...') + R);

              mainRetries = 0;
              mainReconnectTimer = null;
              startWhatsApp().catch(error => {
                console.error(Rd + toSC('fresh main pairing startup failed:') + R, error.message);
              });
            } catch (error) {
              mainReconnectTimer = null;
              console.error(Rd + toSC('main session recovery failed:') + R, error.message);
            }
          }, 1500);

          return;
        }
        mainRetries++;
        if (mainRetries > 20) {
          console.log(Rd + toSC('maximum retries reached. restart manually.') + R);
          return;
        }
        const backoff = Math.min(3000 * mainRetries, 30000);
        console.log(Y + `${toSC('restarting in ')}${backoff / 1000}${toSC('s...')}` + R);
        if (mainReconnectTimer) clearTimeout(mainReconnectTimer);
        mainReconnectTimer = setTimeout(startWhatsApp, backoff);
      }
    });

    if (!global.__stormSubbotStartup) {
      global.__stormSubbotStartup = (async () => {
        await delay(3000);
        await startAllSubBots();
      })().catch(e => {
        global.__stormSubbotStartup = null;
        console.error(toSC('[subbot] restoration failed:'), e.message);
      });
    }

    if (!state.creds.registered) {
      const letters = [
        ['01111','10000','10000','01110','00001','00001','11110'],
        ['11111','00100','00100','00100','00100','00100','00100'],
        ['01110','10001','10001','10001','10001','10001','01110'],
        ['11110','10001','10001','11110','10100','10010','10001'],
        ['10001','11011','10101','10101','10001','10001','10001']
      ];
      const bright = '\x1b[38;5;46m';
      const dark = '\x1b[38;5;22m';
      const reset = '\x1b[0m';
      const width = process.stdout.columns || 80;
      const pad = Math.max(0, Math.floor((width - 58) / 2));
      const rows = [];
      for (let r = 0; r < 7; r++) {
        let line = '';
        letters.forEach((letter, i) => {
          for (const px of letter[r]) line += px === '1' ? bright + B + '██' + reset : '  ';
          if (i < 4) line += '  ';
        });
        rows.push(' '.repeat(pad) + line);
      }
      console.log('\n' + rows.join('\n') + '\n\n' +
        bright + B + toSC('x  fast - reliable - secure  x') + reset + '\n' +
        '\x1b[37m' + B + toSC('pair cli - termux client') + reset + '\n'
      );

      let number = (process.env.MAIN_NUMBER || process.env.OWNER_NUMBER || '').replace(/[^0-9]/g, '');
      if (!number) {
        if (process.stdin.isTTY) {
          number = await ask(C + B + toSC('enter your whatsapp number (country code, no "+", no spaces): ') + R);
          number = number.replace(/[^0-9]/g, '');
        } else {
          console.log(Y + toSC('set main_number in your hosting environment, then restart.') + R);
          await delay(10000);
          return;
        }
      }
      if (number) {
        console.log(Y + '\n' + toSC('looking for an available server...') + R);
        await delay(1200);
        console.log(C + toSC('server found - connecting...') + R);
        await delay(800);
        console.log(Y + toSC('requesting your pairing code...') + R);
        try {
          await delay(1000);
          console.log(C + toSC('generating pairing code...') + R);
          const code = await sock.requestPairingCode(number);
          console.log(
            dark + B + '==================================================' + reset + '\n' +
            bright + B + '[OK] ' + toSC('pairing code generated') + reset + '\n' +
            dark + B + '==================================================' + reset + '\n' +
            '\x1b[37m' + B + toSC('number  : ') + reset + C + number + '\n' +
            '\x1b[37m' + B + toSC('code    : ') + reset + Y + B + code + reset + '\n' +
            dark + B + '==================================================' + reset
          );
        } catch (e) {
          console.log(Rd + toSC('pairing error: ') + e.message + R);
        }
      }
    }

    console.log(C + `${toSC('loaded ')}${global.commands.size} ${toSC('whatsapp commands')}` + R);
    const handler = createMessageHandler(sock, false);
    sock.ev.on('messages.upsert', async (event) => {
      try { await handler(event); } catch (e) { console.log(toSC('main message handler error:'), e.message); }
    });
    sock.ev.on('group-participants.update', async (anu) => {
      try {
        const botId = sock.user?.id?.split(':')[0];
        if (!botId) return;
        await goodbyeCommand.handleGoodbye(sock, anu);
        await handleWelcomeGoodbye(sock, anu, botId);
        await handleAutokick(sock, anu, botId);
        await handleAntipromote(sock, anu, botId);
        await handleAntidemote(sock, anu, botId);
      } catch (e) { console.log(toSC('group update error:'), e.message); }
    });
  }
  return { startWhatsApp };
}
