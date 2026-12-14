/**
 * Safe fetch wrapper that guards against non-JSON, empty, or HTML error payloads
 * to prevent uncaught "JSON.parse: unexpected character at line 1 column 1" runtime errors.
 */
export async function safeFetchJson<T = any>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T | null> {
  try {
    const res = await fetch(input, init);
    if (!res.ok) {
      return null;
    }
    const text = await res.text();
    if (!text || text.trim() === '') {
      return null;
    }
    const trimmed = text.trim();
    // Guard against HTML error pages (<!DOCTYPE html> or <html>) or plain text
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
      return null;
    }
    return JSON.parse(trimmed) as T;
  } catch (err) {
    console.warn('safeFetchJson error:', err);
    return null;
  }
}
