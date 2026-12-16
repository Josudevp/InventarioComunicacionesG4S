const API_URL = import.meta.env.VITE_API_URL || 'https://script.google.com/macros/s/AKfycbxS-fLcKo6WwMZ794lki9hbbyQRHkAexZ-vrnatKtfdeaeKj2ZXf7i9kIe5UTJ_xSH7/exec';
const READ_ACTIONS = new Set([
  'obtener_dashboard',
  'obtener_catalogo',
  'obtener_capmovil',
  'obtener_equipos',
  'obtener_radios',
  'obtener_solicitudes',
  'obtener_movimientos',
  'obtener_despachos_samm',
  'obtener_analitica_inventario',
  'obtener_gastos_mensuales',
  'buscar_equipo_maestro'
]);
const RESPONSE_CACHE_TTL_MS = 30000;
const responseCache = new Map();
const pendingRequests = new Map();
let cacheGeneration = 0;

function apiHeaders() {
  return { 'Content-Type': 'text/plain;charset=utf-8' };
}

function apiPayload(payload) {
  const token = sessionStorage.getItem('g4sSessionToken');
  return token ? { ...payload, token } : payload;
}

export function invalidateApiCache() {
  cacheGeneration++;
  responseCache.clear();
  pendingRequests.clear();
}

function cacheKey(payload, authenticated, token) {
  return JSON.stringify([authenticated, token || null, payload]);
}

export function apiRequest(payload, { authenticated = true, cache = true, timeoutMs = 180000 } = {}) {
  const isRead = authenticated && READ_ACTIONS.has(payload.action);
  if (authenticated && payload.action && !isRead) {
    invalidateApiCache();
    if (typeof window !== 'undefined' && typeof window.invalidateLoadingCaches === 'function') {
    window.invalidateLoadingCaches();
    }
  }
  const requestPayload = authenticated ? apiPayload(payload) : payload;
  const key = cacheKey(payload, authenticated, requestPayload.token);
  if (isRead && cache) {
    const cached = responseCache.get(key);
    if (cached && Date.now() - cached.createdAt < RESPONSE_CACHE_TTL_MS) {
    return Promise.resolve(new Response(cached.body, { status: cached.status, headers: cached.headers }));
    }
    if (pendingRequests.has(key)) {
      return pendingRequests.get(key).then(result => new Response(result.body, {
        status: result.status,
        headers: result.headers
      }));
    }
  }
  const requestGeneration = cacheGeneration;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  const request = fetch(API_URL, {
    method: 'POST',
    body: JSON.stringify(requestPayload),
    headers: apiHeaders(),
    ...(controller ? { signal: controller.signal } : {})
  }).finally(() => {
    if (timeout) clearTimeout(timeout);
  });
  if (!isRead || !cache) return request;
  const pending = request.then(async response => {
    const body = await response.text();
    if (response.ok && requestGeneration === cacheGeneration) {
    responseCache.set(key, {
      body,
      createdAt: Date.now(),
      status: response.status,
      headers: [...response.headers]
    });
    }
    return {
      body,
      status: response.status,
      headers: [...response.headers]
    };
  }).finally(() => {
    if (pendingRequests.get(key) === pending) pendingRequests.delete(key);
  });
  pendingRequests.set(key, pending);
  return pending.then(result => new Response(result.body, {
    status: result.status,
    headers: result.headers
  }));
}
