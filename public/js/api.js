const BASE = '';

async function request(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    ...opts,
    headers,
    body: opts.body && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { status: res.status, ...data };
  return data;
}

export const api = {
  signup: (body) => request('/api/auth/signup', { method: 'POST', body }),
  login: (body) => request('/api/auth/login', { method: 'POST', body }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  me: () => request('/api/auth/me'),
  resetPassword: (body) => request('/api/auth/reset-password', { method: 'POST', body }),

  getMyTank: () => request('/api/tank/me'),
  updateTank: (body) => request('/api/tank/me', { method: 'PATCH', body }),

  getTodayQuests: () => request('/api/quest/today'),
  completeQuest: (routineId) => request(`/api/quest/${routineId}/complete`, { method: 'POST' }),
  completeWaterChange: (body) => request('/api/quest/water-change/complete', { method: 'POST', body }),

  getInventory: () => request('/api/inventory'),
  addItem: (body) => request('/api/inventory', { method: 'POST', body }),
  updateItem: (id, body) => request(`/api/inventory/${id}`, { method: 'PATCH', body }),
  deleteItem: (id) => request(`/api/inventory/${id}`, { method: 'DELETE' }),

  getSettings: () => request('/api/settings'),
  updateSettings: (body) => request('/api/settings', { method: 'PATCH', body }),
  updateProfile: (body) => request('/api/settings/profile', { method: 'PATCH', body }),

  getDex: () => request('/api/dex'),
  getFriendCode: () => request('/api/friends/my-code'),
  visitFriend: (code) => request(`/api/friends/visit/${code}`),
  getFriends: () => request('/api/friends'),
  getRanking: () => request('/api/ranking'),
};
