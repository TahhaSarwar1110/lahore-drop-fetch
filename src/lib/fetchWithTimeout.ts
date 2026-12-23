// AbortController works on older Safari/Chrome that lack AbortSignal.timeout.
export async function fetchWithTimeout(url: string, init: RequestInit, milliseconds: number, request: typeof fetch = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), milliseconds);
  try {
    return await request(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}