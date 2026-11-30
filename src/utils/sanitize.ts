/**
 * Sanitizes user-entered text before storing or rendering:
 * - Strips ASCII control characters (except newlines/tabs where allowed)
 * - Strips HTML angle brackets/script tags to add defense-in-depth alongside React escaping & CSP
 * - Trims and enforces max length
 */
export function sanitizePlainText(input: string, maxLength = 500): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<[^>]*>?/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeSingleLine(input: string, maxLength = 150): string {
  return sanitizePlainText(input, maxLength).replace(/[\r\n]+/g, ' ');
}
