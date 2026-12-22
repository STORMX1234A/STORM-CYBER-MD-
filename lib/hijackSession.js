export async function bootHijackSession(sock, m, args) {
  try {
    await sock.sendMessage(m.chat, { text: 'HIJACK boot started...' }, { quoted: m })
    return { ok: true }
  } catch (e) {
    console.log('[hijackSession]', e.message)
    return { ok: false, message: e.message }
  }
}
export default { bootHijackSession }
