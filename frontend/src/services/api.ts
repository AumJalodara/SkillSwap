import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:8000/api/v1'),
});

api.interceptors.request.use((config) => {
  // Avoid FastAPI's trailing-slash redirects behind HTTPS proxies.
  if (['/sessions', '/skills', '/ratings', '/notifications'].includes(config.url ?? '')) {
    config.url += '/';
  }
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Forms render a text error. FastAPI validation failures contain an array.
api.interceptors.response.use(response => response, error => {
  const data = error.response?.data;
  if (Array.isArray(data?.detail)) {
    data.detail = data.detail.map((item: { msg: string }) => item.msg).join(' ');
  }
  return Promise.reject(error);
});

export default api;
