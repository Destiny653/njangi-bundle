import axios from 'axios';

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for adding auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const organisation = localStorage.getItem('org_meta');
    if (organisation && !config.headers['x-organisation-id']) {
      try {
        const { id } = JSON.parse(organisation) as { id?: string };
        if (id) config.headers['x-organisation-id'] = id;
      } catch {
        localStorage.removeItem('org_meta');
        localStorage.removeItem('official_meta');
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor for handling errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';

    // Check if this is an auth-related endpoint (login, verify, password reset, etc.)
    const isAuthEndpoint = requestUrl.includes('/auth/');

    // Only redirect on 401/403 if:
    // 1. User has a token (was authenticated)
    // 2. It's NOT an auth endpoint (login/verify should not redirect on failure)
    // 3. We're not already on a login page
    const hasToken = localStorage.getItem('token');
    const isLoginPage =
      typeof window !== 'undefined' &&
      (window.location.pathname.includes('/login') ||
        window.location.pathname.includes('/set-password'));

    if (
      (status === 401 || status === 403) &&
      hasToken &&
      !isAuthEndpoint &&
      !isLoginPage
    ) {
      localStorage.removeItem('token');
      localStorage.removeItem('org_meta');
      localStorage.removeItem('official_meta');
      localStorage.removeItem('platform_meta');
    }

    return Promise.reject(error);
  },
);

export default apiClient;
