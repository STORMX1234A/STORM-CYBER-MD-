// ============================================×
// STORM CYBER MD - MESSAGE HANDLER
// DEVELOPED BY STORM X
// ============================================×

import {
  createMessageHandler as createSharedMessageHandler
} from '../lib/handler.js';

export function createMessageHandler(sock, isSubBotSession = false) {
  return createSharedMessageHandler(
    sock,
    isSubBotSession
  );
}
