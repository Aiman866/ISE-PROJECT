// Thin wrapper around fetch for the REST API. The session is an httpOnly cookie,
// so the client never reads or stores a token.

export class ApiError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status;
    this.data = data ?? {};
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, data?.error || 'Something went wrong. Please try again.', data);
  }
  return data;
}

export const authApi = {
  me: () => api('/auth/me'),
  register: (email, password) => api('/auth/register', { method: 'POST', body: { email, password } }),
  verify: (email, code) => api('/auth/verify', { method: 'POST', body: { email, code } }),
  resend: (email) => api('/auth/resend', { method: 'POST', body: { email } }),
  login: (email, password) => api('/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => api('/auth/logout', { method: 'POST' }),
};

export const profileApi = {
  options: () => api('/profiles/options'),
  getMine: () => api('/profiles/me'),
  saveMine: (profile) => api('/profiles/me', { method: 'PUT', body: profile }),
  setPhoto: (photo) => api('/profiles/me/photo', { method: 'PUT', body: { photo } }),
  getStudent: (userId) => api(`/profiles/${encodeURIComponent(userId)}`),
};

export const studentsApi = {
  // Public views of several students; contact number only where the server allows it.
  getMany: (userIds) =>
    userIds.length ? api(`/profiles?ids=${userIds.map(encodeURIComponent).join(',')}`) : Promise.resolve({ profiles: [] }),
};

export const connectionApi = {
  send: (recipientId, category) => api('/connections/requests', { method: 'POST', body: { recipientId, category } }),
  requests: () => api('/connections/requests'),
  accept: (id) => api(`/connections/requests/${id}/accept`, { method: 'POST' }),
  reject: (id) => api(`/connections/requests/${id}/reject`, { method: 'POST' }),
  withdraw: (id) => api(`/connections/requests/${id}/withdraw`, { method: 'POST' }),
  list: () => api('/connections'),
  with: (userId) => api(`/connections/with/${encodeURIComponent(userId)}`),
  remove: (userId, category) =>
    api(`/connections/with/${encodeURIComponent(userId)}/${category}`, { method: 'DELETE' }),
};

export const safetyApi = {
  block: (userId) => api(`/students/${encodeURIComponent(userId)}/block`, { method: 'POST' }),
  unblock: (userId) => api(`/students/${encodeURIComponent(userId)}/block`, { method: 'DELETE' }),
  blocked: () => api('/students/blocked'),
  deleteMyAccount: (password) => api('/students/me', { method: 'DELETE', body: { password } }),
  report: (reportedUserId, reason) => api('/reports', { method: 'POST', body: { reportedUserId, reason } }),
};

export const adminApi = {
  reports: () => api('/admin/reports'),
  dismiss: (reportId) => api(`/admin/reports/${reportId}/dismiss`, { method: 'POST' }),
  removeAccount: (reportId) => api(`/admin/reports/${reportId}/remove-account`, { method: 'POST' }),
  endings: () => api('/admin/email-endings'),
  addEnding: (ending, university) => api('/admin/email-endings', { method: 'POST', body: { ending, university } }),
  removeEnding: (ending) => api(`/admin/email-endings/${encodeURIComponent(ending)}`, { method: 'DELETE' }),
  disputes: () => api('/admin/disputes'),
  overview: () => api('/admin/overview'),
  students: ({ q, page }) => {
    const query = new URLSearchParams();
    if (q) query.set('q', q);
    if (page > 1) query.set('page', String(page));
    return api(`/admin/students?${query}`);
  },
  decideConfirmation: (seatId, decision) => api(`/admin/disputes/${seatId}/confirmation`, { method: 'POST', body: { decision } }),
  decideChallenge: (seatId, decision) => api(`/admin/disputes/${seatId}/challenge`, { method: 'POST', body: { decision } }),
};

export const notificationApi = {
  list: () => api('/notifications'),
  clear: (ids) => api('/notifications/clear', { method: 'POST', body: { ids } }),
};

export const roomApi = {
  search: ({ budget, location, sameGender, amenities, sort, page }) => {
    const query = new URLSearchParams();
    if (budget) query.set('budget', budget);
    if (location) query.set('location', location);
    if (sameGender) query.set('sameGender', 'true');
    if (amenities?.length) query.set('amenities', amenities.join(',')); // S31
    if (sort && sort !== 'match') query.set('sort', sort); // S34
    if (page > 1) query.set('page', String(page));
    return api(`/rooms?${query}`);
  },
  mine: () => api('/rooms/mine'),
  // S32 saved searches
  savedSearches: { list: () => api('/rooms/saved-searches'), save: (f) => api('/rooms/saved-searches', { method: 'POST', body: f }), remove: (id) => api(`/rooms/saved-searches/${id}`, { method: 'DELETE' }) },
  create: (listing) => api('/rooms', { method: 'POST', body: listing }),
  update: (id, listing) => api(`/rooms/${id}`, { method: 'PUT', body: listing }),
  markFilled: (id) => api(`/rooms/${id}/filled`, { method: 'POST' }),
  remove: (id) => api(`/rooms/${id}`, { method: 'DELETE' }),
  request: (id) => api(`/rooms/${id}/request`, { method: 'POST' }),
};

export const rideApi = {
  search: ({ to, date, sameGender, page }) => {
    const query = new URLSearchParams();
    if (to) query.set('to', to);
    if (date) query.set('date', date);
    if (sameGender) query.set('sameGender', 'true');
    if (page > 1) query.set('page', String(page));
    return api(`/rides?${query}`);
  },
  mine: () => api('/rides/mine'),
  // S32 saved searches
  savedSearches: { list: () => api('/rides/saved-searches'), save: (f) => api('/rides/saved-searches', { method: 'POST', body: f }), remove: (id) => api(`/rides/saved-searches/${id}`, { method: 'DELETE' }) },
  get: (id) => api(`/rides/${id}`),
  create: (ride) => api('/rides', { method: 'POST', body: ride }),
  createSeries: (series) => api('/rides/series', { method: 'POST', body: series }), // S33
  update: (id, ride) => api(`/rides/${id}`, { method: 'PUT', body: ride }),
  cancel: (id) => api(`/rides/${id}/cancel`, { method: 'POST' }),
  requestSeat: (id) => api(`/rides/${id}/seats`, { method: 'POST' }),
  acceptSeat: (seatId) => api(`/rides/seats/${seatId}/accept`, { method: 'POST' }),
  rejectSeat: (seatId) => api(`/rides/seats/${seatId}/reject`, { method: 'POST' }),
  cancelSeat: (seatId) => api(`/rides/seats/${seatId}/cancel`, { method: 'POST' }),
  mark: (seatId, mark) => api(`/rides/seats/${seatId}/mark`, { method: 'POST', body: { mark } }),
  rate: (seatId, stars) => api(`/rides/seats/${seatId}/rating`, { method: 'POST', body: { stars } }),
  challenge: (seatId, ground) => api(`/rides/seats/${seatId}/challenge`, { method: 'POST', body: { ground } }),
  ratingsReceived: () => api('/rides/ratings/received'),
  reputation: (userId) => api(`/rides/reputation/${userId}`), // S26 trust badges
};

export const expenseApi = {
  settleUp: () => api('/expenses/settle-up'), // S27
  list: () => api('/expenses'),
  create: (expense) => api('/expenses', { method: 'POST', body: expense }),
  update: (id, expense) => api(`/expenses/${id}`, { method: 'PUT', body: expense }),
  remove: (id) => api(`/expenses/${id}`, { method: 'DELETE' }),
  markPaid: (id, userId) => api(`/expenses/${id}/shares/${userId}/paid`, { method: 'POST' }),
};

export const matchApi = {
  find: ({ category, degree, semester, sameGender, q, page }) => {
    const query = new URLSearchParams({ category });
    if (degree) query.set('degree', degree);
    if (semester) query.set('semester', semester);
    if (sameGender) query.set('sameGender', 'true');
    if (q) query.set('q', q);
    if (page > 1) query.set('page', String(page));
    return api(`/matches?${query}`);
  },
  groups: ({ sameGender }) => api(`/matches/groups${sameGender ? '?sameGender=true' : ''}`), // S35
};
