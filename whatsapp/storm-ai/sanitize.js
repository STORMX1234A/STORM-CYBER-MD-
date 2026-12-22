export function redactSensitiveText(value) {
  let text = String(value ?? '')

  // Private key blocks.
  text = text.replace(
    /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gi,
    '[PRIVATE KEY REDACTED]'
  )

  // Passwords, API keys, tokens and client secrets.
  text = text.replace(
    /(\b(?:api[_-]?key|access[_-]?token|auth[_-]?token|refresh[_-]?token|client[_-]?secret|password|passwd|secret|private[_-]?key)\b\s*[:=]\s*)(?:"[^"]*"|'[^']*'|`[^`]*`|[^\s,;]+)/gi,
    '$1[REDACTED]'
  )

  // Authorization headers.
  text = text.replace(
    /\b(Bearer\s+)[A-Za-z0-9._~+/-]{8,}=?/gi,
    '$1[REDACTED]'
  )

  // Common provider and source-control credential formats.
  text = text.replace(
    /\b(?:gsk_[A-Za-z0-9]{12,}|sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{30,})\b/g,
    '[API TOKEN REDACTED]'
  )

  // JSON-style credential fields.
  text = text.replace(
    /("(?:apiKey|accessToken|refreshToken|clientSecret|password|secret)"\s*:\s*)"[^"]*"/gi,
    '$1"[REDACTED]"'
  )

  // JWT-like tokens.
  text = text.replace(
    /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
    '[JWT REDACTED]'
  )

  return text
}
