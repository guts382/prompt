import { NeedRequestInput, NeedRequestInputSchema } from '../types/domain';

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '/': '&#x2F;'
};

function stripControlChars(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    out += code <= 31 || code === 127 ? ' ' : raw[i];
  }
  return out.trim();
}

/**
 * Escapes HTML special characters to prevent XSS in dynamic text or AI outputs.
 */
export function sanitizeText(raw: string): string {
  return stripControlChars(raw).replace(/[&<>"'/]/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

/**
 * Strips potentially unsafe markup while keeping readable plain text for React rendering.
 */
export function stripUnsafeMarkup(raw: string): string {
  const withoutScripts = raw.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  return stripControlChars(withoutScripts.replace(/<[^>]+>/g, ''));
}

/**
 * Validates and sanitizes an incoming relief request using Zod.
 */
export function validateNeedRequest(input: unknown): NeedRequestInput {
  const parsed = NeedRequestInputSchema.parse(input);
  return {
    ...parsed,
    requesterName: stripUnsafeMarkup(parsed.requesterName),
    locationName: stripUnsafeMarkup(parsed.locationName),
    notes: stripUnsafeMarkup(parsed.notes ?? '')
  };
}
