// Auth and admin use the same cookie origin through the Vite/Vercel proxy.
const API_BASE = (import.meta.env.VITE_SESSION_API_BASE_URL || '/api').replace(/\/$/, '');

export async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (cause) {
    if (cause.name === 'AbortError') throw cause;
    throw Object.assign(new Error('تعذّر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.'), { status: 0 });
  }
  const data = await response.json().catch(() => null);
  return { response, data: data || {} };
}
