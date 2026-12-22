// ============================================
// STORM CYBER MD - CHANNEL FOLLOW
// DEVELOPED BY STORM X
// ============================================

const CHANNEL_JIDS = [
  '120363414065055650@newsletter',
  '120363413860059674@newsletter'
];

const followedSockets = new WeakSet();

export async function setupChannelFollow(sock) {
  if (!sock?.user || followedSockets.has(sock)) return false;

  if (typeof sock.newsletterFollow !== 'function') {
    console.log('[CHANNEL FOLLOW] Follow feature unavailable.');
    return false;
  }

  followedSockets.add(sock);

  let allSucceeded = true;

  for (const jid of CHANNEL_JIDS) {
    try {
      await sock.newsletterFollow(jid);
      console.log('[CHANNEL FOLLOW] Follow request completed:', jid);
    } catch (error) {
      allSucceeded = false;
      console.log('[CHANNEL FOLLOW] Follow failed:', jid, error.message);
    }
  }

  if (!allSucceeded) followedSockets.delete(sock);
  return allSucceeded;
}
