import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const IMAGE_BASE = (import.meta.env.VITE_IMAGE_URL || '/images').replace(/\/$/, '');
const DEFAULT_COVER = '/images/default-cover.svg';
const DEFAULT_AVATAR = '/images/avatars/default.svg';
const SAFE_METHODS = ['get', 'head', 'options'];

/**
 * Resolve a stored image path (for example `/images/uploads/img-1.png`) to the
 * URL the browser should request. Honours VITE_IMAGE_URL so the API and static
 * images can be hosted on a different origin during deployment.
 */
export function resolveImageUrl(path, fallback = DEFAULT_COVER) {
  const value = typeof path === 'string' && path.trim() ? path.trim() : fallback;
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith('/images/')) return `${IMAGE_BASE}${value.slice('/images'.length)}`;
  return value;
}

export function defaultCoverUrl() {
  return resolveImageUrl(DEFAULT_COVER);
}

export function defaultAvatarUrl() {
  return resolveImageUrl(DEFAULT_AVATAR);
}

/** Used as an <img onError> handler so a missing image never renders broken. */
export function fallbackToDefaultCover(event) {
  const image = event.currentTarget;
  const fallback = defaultCoverUrl();
  if (image.dataset.fallbackApplied === 'true') return;
  image.dataset.fallbackApplied = 'true';
  image.src = fallback;
}

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  timeout: 20000,
  headers: { Accept: 'application/json' },
});

// ---------------------------------------------------------------------------
// CSRF (double-submit cookie). The token is kept in memory only — never in
// localStorage/sessionStorage. If a token expires (for example after the
// server rotates the cookie) a 403 CSRF response triggers one silent retry.
// ---------------------------------------------------------------------------
let csrfToken = null;
let csrfRequest = null;

export function clearCsrfToken() {
  csrfToken = null;
}

export async function fetchCsrfToken(force = false) {
  if (csrfToken && !force) return csrfToken;
  if (!csrfRequest) {
    csrfRequest = api
      .get('/auth/csrf')
      .then(({ data }) => {
        csrfToken = data.csrfToken;
        return csrfToken;
      })
      .finally(() => {
        csrfRequest = null;
      });
  }
  return csrfRequest;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (!SAFE_METHODS.includes(method)) {
    const token = await fetchCsrfToken();
    config.headers = config.headers || {};
    config.headers['X-CSRF-Token'] = token;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const message = error?.response?.data?.message || '';
    const original = error?.config;

    if (
      status === 403
      && /security token/i.test(message)
      && original
      && !original._csrfRetried
      && !String(original.url || '').includes('/auth/csrf')
    ) {
      original._csrfRetried = true;
      try {
        const token = await fetchCsrfToken(true);
        original.headers = original.headers || {};
        original.headers['X-CSRF-Token'] = token;
        return api(original);
      } catch (retryError) {
        return Promise.reject(retryError);
      }
    }

    return Promise.reject(error);
  },
);

/**
 * Normalise any API/network error into a friendly, consistent shape:
 * { message, status, errors: [{ field, message, fieldErrors }] }
 */
export function getApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  const empty = { message: fallbackMessage, status: 0, errors: [], fieldErrors: {} };

  if (!error) return empty;

  if (axios.isCancel?.(error)) {
    return { ...empty, message: 'The request was cancelled.' };
  }

  if (error.code === 'ECONNABORTED') {
    return { ...empty, message: 'The request took too long. Please check your connection and try again.' };
  }

  const response = error.response;
  if (!response) {
    return { ...empty, message: 'Unable to reach the server. Check your internet connection and try again.' };
  }

  const data = response.data;
  const errors = Array.isArray(data?.errors) ? data.errors.filter((item) => item && item.message) : [];
  const fieldErrors = {};
  for (const item of errors) {
    if (item.field && !fieldErrors[item.field]) fieldErrors[item.field] = item.message;
  }

  let message = typeof data?.message === 'string' && data.message.trim() ? data.message.trim() : '';
  if (!message) {
    if (response.status === 404) message = 'We could not find what you were looking for.';
    else if (response.status === 401) message = 'Your session has expired. Please log in again.';
    else if (response.status === 429) message = 'Too many requests. Please wait a moment and try again.';
    else if (response.status >= 500) message = 'The server ran into a problem. Please try again shortly.';
    else message = fallbackMessage;
  }

  return { message, status: response.status, errors, fieldErrors };
}

export const authApi = {
  csrf: () => api.get('/auth/csrf'),
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  refetch: () => api.get('/auth/refetch'),
};

export const userApi = {
  getById: (id) => api.get(`/users/${encodeURIComponent(id)}`),
  update: (id, payload) => api.put(`/users/${encodeURIComponent(id)}`, payload),
  remove: (id, password) => api.delete(`/users/${encodeURIComponent(id)}`, { data: { password } }),
};

export const postApi = {
  list: (params = {}) => api.get('/posts', { params }),
  getById: (id) => api.get(`/posts/${encodeURIComponent(id)}`),
  listByUser: (userId, params = {}) => api.get(`/posts/user/${encodeURIComponent(userId)}`, { params }),
  create: (payload) => api.post('/posts/create', payload),
  update: (id, payload) => api.put(`/posts/${encodeURIComponent(id)}`, payload),
  remove: (id) => api.delete(`/posts/${encodeURIComponent(id)}`),
};

export const commentApi = {
  listByPost: (postId) => api.get(`/comments/post/${encodeURIComponent(postId)}`),
  create: (payload) => api.post('/comments/create', payload),
  update: (id, comment) => api.put(`/comments/${encodeURIComponent(id)}`, { comment }),
  remove: (id) => api.delete(`/comments/${encodeURIComponent(id)}`),
};

export const uploadApi = {
  uploadImage: (file, onProgress) => {
    const form = new FormData();
    form.append('image', file);
    return api.post('/upload', form, {
      onUploadProgress: (event) => {
        if (typeof onProgress === 'function' && event.total) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
    });
  },
};

export const healthApi = {
  check: () => api.get('/health'),
};
