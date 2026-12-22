// STORM CYBER MD - QUIET LOG FILTER
// Suppresses routine diagnostics while preserving real errors.

const originalError = console.error;
const originalLog = console.log;
const originalWarn = console.warn;

function isKnownNoise(args) {
  const message = args.map(value =>
    typeof value === 'string' ? value : ''
  ).join(' ');

  return [
    'Bad MAC',
    'Session error',
    'MessageCounterError',
    'Failed to decrypt',
    '[PAIR DEBUG]',
    '[PAIR SOCKET CHECK]',
    '[MAIN PAIR CLOSE DIAGNOSTIC]'
  ].some(pattern => message.includes(pattern));
}

function isRoutineOutput(args) {
  const message = args.map(value =>
    typeof value === 'string' ? value : ''
  ).join(' ').toLowerCase();

  return (
    message.includes('websocket open') ||
    message.includes('websocket closed') ||
    message.includes('websocket error') ||
    message.includes('[channel follow] follow request completed') ||
    message.includes('[storm diagnostic]') ||
    message.includes('[main pair close diagnostic]') ||
    message.includes('[pair debug]') ||
    message.includes('[session debug]') ||
    message.includes('[pair socket check]')
  );
}

console.error = (...args) => {
  if (isKnownNoise(args)) return;
  originalError(...args);
};

console.log = (...args) => {
  if (isKnownNoise(args) || isRoutineOutput(args)) return;
  originalLog(...args);
};

console.warn = (...args) => {
  if (isKnownNoise(args) || isRoutineOutput(args)) return;
  originalWarn(...args);
};
