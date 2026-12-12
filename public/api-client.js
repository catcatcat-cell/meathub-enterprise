/**
 * MeatHub Enterprise – Strict TiDB Cloud API Client
 * Always uses real Node/Vercel + TiDB Cloud REST API over HTTP/HTTPS (no silent localStorage database fallback).
 * Only allows offline preview when opened directly as a local file:// URL without a server.
 */

window.MeatHubApi = (() => {
  const TOKEN_KEY = 'meathub_enterprise_token';
  let dbConnected = false;
  let healthError = '';

  function getToken() {
    try { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
  }

  function setToken(token) {
    try {
      if (token) {
        sessionStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(TOKEN_KEY, token);
      } else {
        sessionStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(TOKEN_KEY);
      }
    } catch { /* ignore */ }
  }

  async function detectBackend() {
    if (window.location.protocol === 'file:') {
      dbConnected = false;
      healthError = 'Opened offline via file://';
      return false;
    }
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      dbConnected = Boolean(res.ok && json && json.ok && json.db);
      healthError = dbConnected ? '' : (json.error || `TiDB Cloud unavailable (${res.status})`);
      return dbConnected;
    } catch (err) {
      dbConnected = false;
      healthError = err.message || 'Could not reach backend API.';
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
      const err = new Error(data.error || `Request failed (${res.status})`);
      if (data.fieldErrors) err.fieldErrors = data.fieldErrors;
      if (data.missingFields) err.missingFields = data.missingFields;
      throw err;
    }
    return data;
  }

  return {
    get isBackendMode() { return window.location.protocol !== 'file:'; },
    get isDbConnected() { return dbConnected; },
    get healthError() { return healthError; },
    detectBackend,
    getToken,
    setToken,
    request
  };
})();
