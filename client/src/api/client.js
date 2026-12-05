export const CATEGORIES = [
  'Water Bottles',
  'ID Cards',
  'Books & Notebooks',
  'Electronics',
  'Stationery',
  'Keys',
  'Bags',
  'Clothing',
  'Sports Equipment',
  'Other'
];

const TOKEN_KEY = 'findingit_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = { ...(options.headers || {}) };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: 'Unexpected server response.' };
  }

  if (!res.ok) {
    const err = new Error(data?.error || 'Request failed.');
    err.status = res.status;
    err.errors = data?.errors || {};
    throw err;
  }

  return data;
}

export const api = {
  auth: {
    register: (payload) =>
      request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    login: (payload) =>
      request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    demo: (email) =>
      request('/api/auth/demo', { method: 'POST', body: JSON.stringify({ email }) }),
    me: () => request('/api/auth/me')
  },
  items: {
    stats: () => request('/api/items/stats'),
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') {
          qs.set(k, String(v));
        }
      });
      const queryStr = qs.toString();
      return request(`/api/items${queryStr ? `?${queryStr}` : ''}`);
    },
    mine: () => request('/api/items/mine'),
    get: (id) => request(`/api/items/${encodeURIComponent(id)}`),
    create: (formData) =>
      request('/api/items', { method: 'POST', body: formData }),
    markReturned: (id) =>
      request(`/api/items/${encodeURIComponent(id)}/return`, { method: 'PATCH' }),
    remove: (id) =>
      request(`/api/items/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
  claims: {
    list: () => request('/api/claims'),
    create: (payload) =>
      request('/api/claims', { method: 'POST', body: JSON.stringify(payload) }),
    approve: (id) =>
      request(`/api/claims/${encodeURIComponent(id)}/approve`, { method: 'PATCH' }),
    reject: (id) =>
      request(`/api/claims/${encodeURIComponent(id)}/reject`, { method: 'PATCH' }),
    sendMessage: (id, body) =>
      request(`/api/claims/${encodeURIComponent(id)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body })
      })
  }
};
