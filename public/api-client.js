/**
 * MeatHub Enterprise – Dual-Mode API Client
 * Uses real Node/Vercel + TiDB Cloud REST API when backend is reachable,
 * and falls back cleanly to localStorage mode when opened directly as a static preview.
 */

window.MeatHubApi = (() => {
  const TOKEN_KEY = 'meathub_enterprise_token';
  let backendAvailable = null; // null = unknown, true = online backend, false = offline local demo

  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
  }

  function setToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch { /* ignore */ }
  }

  async function detectBackend() {
    if (window.location.protocol === 'file:') {
      backendAvailable = false;
      return false;
    }
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (!res.ok) {
        backendAvailable = false;
        return false;
      }
      const json = await res.json();
      backendAvailable = Boolean(json && json.ok && json.db);
      return backendAvailable;
    } catch {
      backendAvailable = false;
      return false;
    }
  }

  async function request(url, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  return {
    get isBackendMode() { return backendAvailable === true; },
    detectBackend,
    getToken,
    setToken,
    request
  };
})();
