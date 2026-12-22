// ============================================
// STORM CYBER MD - RUNTIME SYSTEM
// DEVELOPED BY STORM X
// ============================================

import fs from 'fs';

let connectedCount = 0;
const startTime = Date.now();

// ============================================
// CONNECTED SUBBOT COUNT
// ============================================

export function syncConnectedCount() {
  try {
    let count = 0;

    for (const [, session] of global.activeSessions || []) {
      if (session?.connected && session?.sock) {
        count++;
      }
    }

    if (count === 0 && global.subbots.size > 0) {
      count = global.subbots.size;
    }

    connectedCount = count;
    return connectedCount;
  } catch {
    return global.subbots.size;
  }
}

export function getConnected() {
  return syncConnectedCount();
}

// ============================================
// BOT RUNTIME
// ============================================

export function runtime() {
  let seconds = Math.floor(
    (Date.now() - startTime) / 1000
  );

  const days = Math.floor(seconds / 86400);
  seconds %= 86400;

  const hours = Math.floor(seconds / 3600);
  seconds %= 3600;

  const minutes = Math.floor(seconds / 60);

  return {
    d: days,
    h: hours,
    m: minutes,
    s: seconds % 60
  };
}

// ============================================
// COUNT REGISTERED USERS
// ============================================

export function countUsers() {
  try {
    return fs.readdirSync('./sessions').filter(folder => {
      try {
        const file = './sessions/' + folder + '/creds.json';

        if (!fs.existsSync(file)) {
          return false;
        }

        const creds = JSON.parse(
          fs.readFileSync(file, 'utf8')
        );

        return creds.registered === true;
      } catch {
        return false;
      }
    }).length;
  } catch (error) {
    console.log('countUsers error:', error.message);
    return 0;
  }
}
