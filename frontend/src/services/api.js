import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const readCookie = (name) => {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : '';
};

const CSRF_STORAGE_KEY = 'df_csrf_token';
const AUTH_STORAGE_KEY = 'df_auth_token';

let inMemoryCsrfToken = '';
let inMemoryAuthToken = '';

const safeGetStorage = (storage, key) => {
  try {
    return storage.getItem(key) || '';
  } catch {
    return '';
  }
};

const safeSetStorage = (storage, key, val) => {
  try {
    if (val) storage.setItem(key, val);
    else storage.removeItem(key);
  } catch {
    // ignore storage quota / privacy errors
  }
};

export const setCsrfToken = (token) => {
  inMemoryCsrfToken = token || '';
  safeSetStorage(window.sessionStorage, CSRF_STORAGE_KEY, inMemoryCsrfToken);
};

export const getCsrfToken = () =>
  inMemoryCsrfToken || safeGetStorage(window.sessionStorage, CSRF_STORAGE_KEY) || readCookie('df_csrf');

export const setAuthToken = (token) => {
  inMemoryAuthToken = token || '';
  safeSetStorage(window.localStorage, AUTH_STORAGE_KEY, inMemoryAuthToken);
};

export const getAuthToken = () =>
  inMemoryAuthToken || safeGetStorage(window.localStorage, AUTH_STORAGE_KEY);

export const clearAuthTokens = () => {
  setCsrfToken('');
  setAuthToken('');
};

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 130000,
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const method = (config.method || 'get').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCsrfToken();
    if (csrf) {
      config.headers['x-csrf-token'] = csrf;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const data = response.data?.data;
    if (data?.csrfToken) setCsrfToken(data.csrfToken);
    if (data?.token) setAuthToken(data.token);
    return response;
  },
  async (error) => {
    const original = error.config;
    const code = error.response?.data?.code;
    if (
      error.response?.status === 403 &&
      code === 'CSRF_INVALID' &&
      original &&
      !original._csrfRetried
    ) {
      original._csrfRetried = true;
      try {
        const csrfRes = await api.get('/auth/csrf');
        const nextToken = csrfRes.data?.data?.csrfToken;
        if (nextToken) {
          setCsrfToken(nextToken);
          original.headers = original.headers || {};
          original.headers['x-csrf-token'] = nextToken;
          return api(original);
        }
      } catch {
        // fall through to standard error handling
      }
    }

    const message =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong. Please try again.';
    const err = new Error(message);
    err.status = error.response?.status;
    err.code = code;
    err.details = error.response?.data?.details;
    return Promise.reject(err);
  }
);

export const authAPI = {
  getCsrf: () => api.get('/auth/csrf'),
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
};

export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  deleteAccount: (data) => api.delete('/users/account', { data }),
  exportUrl: (format = 'json') => `${API_BASE_URL}/users/export?format=${format}`,
};

export const taskAPI = {
  list: (params) => api.get('/tasks', { params }),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  updateStatus: (id, data) => api.patch(`/tasks/${id}/status`, data),
  duplicate: (id) => api.post(`/tasks/${id}/duplicate`),
  remove: (id) => api.delete(`/tasks/${id}`),
  bulk: (data) => api.post('/tasks/bulk', data),
  reorder: (orderedIds) => api.patch('/tasks/reorder', { orderedIds }),
  getTomorrowPlan: (dateKey) => api.get('/tasks/tomorrow-plan', { params: { dateKey } }),
  saveTomorrowPlan: (data) => api.put('/tasks/tomorrow-plan', data),
  carryForward: (data) => api.post('/tasks/carry-forward', data),
};

export const habitAPI = {
  list: (params) => api.get('/habits', { params }),
  create: (data) => api.post('/habits', data),
  update: (id, data) => api.put(`/habits/${id}`, data),
  remove: (id) => api.delete(`/habits/${id}`),
  log: (id, data) => api.post(`/habits/${id}/log`, data),
  history: (id, days = 90) => api.get(`/habits/${id}/history`, { params: { days } }),
};

export const goalAPI = {
  list: () => api.get('/goals'),
  create: (data) => api.post('/goals', data),
  update: (id, data) => api.put(`/goals/${id}`, data),
  remove: (id) => api.delete(`/goals/${id}`),
};

export const projectAPI = {
  list: () => api.get('/projects'),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  remove: (id) => api.delete(`/projects/${id}`),
};

export const focusAPI = {
  complete: (data) => api.post('/focus/complete', data),
  history: (limit = 30) => api.get('/focus/history', { params: { limit } }),
};

export const journalAPI = {
  list: (params) => api.get('/journals', { params }),
  upsert: (data) => api.post('/journals', data),
  remove: (id) => api.delete(`/journals/${id}`),
};

export const noteAPI = {
  list: (params) => api.get('/notes', { params }),
  get: (id) => api.get(`/notes/${id}`),
  create: (data) => api.post('/notes', data),
  update: (id, data) => api.put(`/notes/${id}`, data),
  remove: (id) => api.delete(`/notes/${id}`),
  generate: (data) => api.post('/notes/generate', data),
  transform: (id, data) => api.post(`/notes/${id}/transform`, data),
};

export const reviewAPI = {
  list: () => api.get('/reviews'),
  saveDaily: (data) => api.post('/reviews/daily', data),
  saveWeekly: (data) => api.post('/reviews/weekly', data),
  saveMonthly: (data) => api.post('/reviews/monthly', data),
};

export const analyticsAPI = {
  overview: () => api.get('/analytics/overview'),
  weekly: (date) => api.get('/analytics/weekly', { params: { date } }),
  monthly: (date) => api.get('/analytics/monthly', { params: { date } }),
  categories: (date) => api.get('/analytics/categories', { params: { date } }),
  heatmap: (days = 180) => api.get('/analytics/heatmap', { params: { days } }),
  calendar: (startDate, endDate) => api.get('/analytics/calendar', { params: { startDate, endDate } }),
};

export const aiAPI = {
  status: () => api.get('/ai/status'),
  saveCredentials: (data) => api.post('/ai/credentials', data),
  validateCredentials: () => api.post('/ai/credentials/validate'),
  deleteCredentials: () => api.delete('/ai/credentials'),
  chat: (data) => api.post('/ai/chat', data),
  dailyInsight: () => api.post('/ai/daily-insight'),
  weeklyReview: () => api.post('/ai/weekly-review'),
  monthlyReview: () => api.post('/ai/monthly-review'),
  tomorrowPlan: (data) => api.post('/ai/tomorrow-plan', data),
  taskPreview: (prompt) => api.post('/ai/create-task-preview', { prompt }),
};

export const extrasAPI = {
  achievements: () => api.get('/extras/achievements'),
  notifications: () => api.get('/extras/notifications'),
  markNotificationsRead: () => api.post('/extras/notifications/read'),
  search: (q) => api.get('/extras/search', { params: { q } }),
  timeCapsules: () => api.get('/extras/time-capsules'),
  createTimeCapsule: (data) => api.post('/extras/time-capsules', data),
  deleteTimeCapsule: (id) => api.delete(`/extras/time-capsules/${id}`),
};
