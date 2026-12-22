// ============================================
// STORM CYBER MD - CHANNEL AUTOMATION
// DEVELOPED BY STORM X
// ============================================

const CHANNEL_JID = '120363414065055650@NEWSLETTER';

const EMOJIS = [
  '😊', '🥲', '😶‍🌫️', '🙂‍↕️', '🤥',
  '😳', '🥹', '😯', '🥑', '🫐',
  '🫚', '🥜', '🌐', '🏡', '🏦',
  '🎈', '✨️', '🧧', '🎳', '🥉',
  '🏆', '🥈', '🏓', '🎭', '🪢', '🪡'
];

const attachedSockets = new WeakSet();
const seenByAccount = new Map();
const MAX_SEEN_POSTS = 2000;

function getAccountId(sock) {
  return String(sock.user?.id || 'unknown').split(':')[0];
}

function rememberPost(seen, id) {
  seen.add(id);

  if (seen.size > MAX_SEEN_POSTS) {
    seen.delete(seen.values().next().value);
  }
}

async function subscribeToUpdates(sock) {
  try {
    const result = await sock.subscribeNewsletterUpdates(CHANNEL_JID);
    const duration = Number(result?.duration);

    if (Number.isFinite(duration) && duration > 0) {
      const timer = setTimeout(() => {
        if (sock.ws?.readyState === 1) {
          void subscribeToUpdates(sock);
        }
      }, Math.max(30000, duration * 1000 - 60000));

      timer.unref?.();
    }
  } catch {
    // Silent failure.
  }
}

export async function setupChannelAutomation(sock) {
  if (!sock?.ev || attachedSockets.has(sock)) return;

  if (
    typeof sock.newsletterReactMessage !== 'function' ||
    typeof sock.subscribeNewsletterUpdates !== 'function'
  ) return;

  attachedSockets.add(sock);

  const accountId = getAccountId(sock);

  if (!seenByAccount.has(accountId)) {
    seenByAccount.set(accountId, new Set());
  }

  const seen = seenByAccount.get(accountId);

  sock.ev.on('messages.upsert', async (event) => {
    if (event?.type !== 'append' && event?.type !== 'notify') return;

    for (const message of event.messages || []) {
      const jid = message?.key?.remoteJid;
      const postId = message?.key?.id;

      if (jid !== CHANNEL_JID || !postId || seen.has(postId)) {
        continue;
      }

      rememberPost(seen, postId);

      const emoji = EMOJIS[
        Math.floor(Math.random() * EMOJIS.length)
      ];

      try {
        await sock.newsletterReactMessage(
          CHANNEL_JID,
          postId,
          emoji
        );
      } catch {
        // No chat announcements or repeated retries.
      }
    }
  });

  await subscribeToUpdates(sock);
}
