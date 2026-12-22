global.messageCache = global.messageCache || new Map();
import "dotenv/config";
import { startTelegram } from './telegram/bot.js';
import { startServerAPI } from './core/apiServer.js';

// \\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\×
// ============================================
// STORM CYBER MD - MAIN INDEX - YOU ARE THE START ENGINE
// DEVELOPED BY STORM X        | WORK HARD TO START THE BOT 
// ============================================×

// ============================================×
// IMPORTS
// ============================================×

// ============================================×
// Core startup and connection 
// ============================================×
import { createStartup } from './core/startup.js';
import { createWhatsAppConnection } from './core/whatsappConnection.js';
import { createSubbotManager } from './core/subbotManager.js';
import { resetLoggedOutSession } from './whatsapp/pairManager.js';
import { installVVCache } from './whatsapp/vvcache.js';

// ================================================×
// Core handlers and loaders
// ================================================×
import { createMessageHandler } from './core/messageHandler.js';
import { loadCommands } from './core/commandLoader.js';

// ================================================×
// Core utilities
// ================================================×
import { setMeta } from './core/sessionMeta.js';
import { R, Rd } from './core/terminal.js';
import { delay, fmtTime } from './core/helpers.js';

// =================================================×
// Runtime functions
// =================================================×
import {
  syncConnectedCount,
  getConnected,
  runtime,
  countUsers
} from './core/runtime.js';

// =================================================×
// Core initialization
// =================================================×
import './core/logFilter.js';
import './core/directories.js';

// =================================================×
// Telegram
// =================================================×

// WhatsApp event handlers
import { handleWelcomeGoodbye } from './whatsapp/welcome.js';
import { handleAutokick } from './whatsapp/autokick.js';
import { handleAntipromote } from './whatsapp/antipromote.js';
import { handleAntidemote } from './whatsapp/antidemote.js';

// =================================================×
// WhatsApp automute
// =================================================×
import {
  restoreAutoActions,
  scheduleAutoAction,
  saveAutoMuteSchedule
} from './whatsapp/automute.js';
import { restoreGroupLocks } from './whatsapp/grouplock.js';

// =================================================×
// WhatsApp session engine
// =================================================×
import {
  activeSessions,
  startSession,
  clearSession,
  getPairingCode,
  resumeSessions,
  hasRegisteredCredentials
} from './whatsapp/pairManager.js';


// ============================================×
// GLOBAL VARIABLES
// ============================================×

global.loadCommands = loadCommands;

global.subbots = new Map();
global.subbotOwners = [];
global.commands = new Map();
global.sessionMeta = new Map();
global.reconnectTimers = new Map();


// ============================================×
// AUTOMUTE GLOBAL FUNCTIONS
// ============================================×

global.scheduleAutoAction = scheduleAutoAction;
global.saveAutoMuteSchedule = saveAutoMuteSchedule;


// ============================================×
// EXPOSE GLOBAL FUNCTIONS
// ============================================×

global.createMessageHandler = createMessageHandler;
global.setMeta = setMeta;

global.getConnected = getConnected;
global.countUsers = countUsers;

global.delay = delay;
global.runtime = runtime;
global.fmtTime = fmtTime;


// ============================================×
// SUBBOT CONNECTION MANAGEMENT
// ============================================×

const { startAllSubBots } = createSubbotManager({
  createMessageHandler,

  handleWelcomeGoodbye,
  handleAutokick,
  handleAntipromote,
  handleAntidemote,

  setMeta,
  syncConnectedCount,

  restoreAutoActions,
  restoreGroupLocks,

  activeSessions,
  clearSession,
  hasRegisteredCredentials,
  startSession,
  getPairingCode,
  resetLoggedOutSession,
  resumeSessions,

  R,
  Rd
});


// ============================================×
// MAIN WHATSAPP CONNECTION
// ============================================×

const { startWhatsApp } = createWhatsAppConnection({
  startAllSubBots
});


// ============================================×
// SAFE STARTUP
// ============================================×

const { safeStart } = createStartup({
  loadCommands,
  startWhatsApp,
  startServerAPI,
  startTelegram,
  R,
  Rd
});


// ============================================×
// START STORM CYBER MD
// ============================================×

safeStart().catch(error => {
  console.error(
    'FATAL STARTUP ERROR:',
    error
  );
});

