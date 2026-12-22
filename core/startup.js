import { initializeLocalDatabase } from '../local-system/database.js';
import { recoverPermanentDisconnects } from './permanentDisconnectRecovery.js';

export function createStartup({
  loadCommands,
  startWhatsApp,
  startServerAPI,
  startTelegram,
  R,
  Rd
}) {
  let startupReady = false;

  async function safeStart() {
    await loadCommands();

    // Initialize the local database before any session operations.
    initializeLocalDatabase();

    // Recover interrupted permanent disconnects.
    try {
      await recoverPermanentDisconnects();
    } catch (error) {
      console.log(
        Rd + 'Permanent disconnect recovery failed. Bot startup blocked: ' +
        error.message + R
      );
      return;
    }

    // Start the local API without blocking WhatsApp.
    if (typeof startServerAPI === 'function') {
      startServerAPI().catch(error => {
        console.log(Rd + 'ServerAPI start failed: ' + error.message + R);
      });
    }

    // Telegram starts only after local database initialization.
    if (typeof startTelegram === 'function') {
      startTelegram().catch(error => {
        console.error(
          '[Telegram] Startup failed; WhatsApp will continue:',
          error?.message || error
        );
      });
    }

    startupReady = true;

    try {
      await startWhatsApp();
    } catch (error) {
      console.log(Rd + 'WhatsApp start failed: ' + error.message + R);
      setTimeout(safeWhatsAppRestart, 5000);
    }
  }

  async function safeWhatsAppRestart() {
    if (!startupReady) return;

    try {
      await startWhatsApp();
    } catch (error) {
      console.log(Rd + 'WhatsApp restart failed: ' + error.message + R);
      setTimeout(safeWhatsAppRestart, 10000);
    }
  }

  return { safeStart };
}
