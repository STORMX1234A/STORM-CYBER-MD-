// ============================================
// STORM CYBER MD - SESSION METADATA
// DEVELOPED BY STORM X
// ============================================

export function setMeta(number, data) {
  const old = global.sessionMeta.get(number) || {};

  global.sessionMeta.set(number, {
    ...old,
    ...data
  });
}
