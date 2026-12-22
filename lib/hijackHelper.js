export function extractPhone(jid = '') { return String(jid).split('@')[0].replace(/\D/g, '') }
export function rankOf(a, b) { return 0 }
export async function resolveJid(sock, num) { return String(num).replace(/\D/g,'') + '@s.whatsapp.net' }
export async function checkAccountStatus(num) { return { exists: true } }
export default { extractPhone, rankOf, resolveJid, checkAccountStatus }
