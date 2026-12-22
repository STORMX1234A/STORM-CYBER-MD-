// ============================================
// STORM CYBER MD - DIRECTORY MANAGER
// DEVELOPED BY STORM X
// ============================================

import fs from 'fs';

const requiredFolders = [
  './src/database/session',
  './sessions',
  './database',
  './commands',
  './assets'
];

for (const folder of requiredFolders) {
  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder, { recursive: true });
  }
}
