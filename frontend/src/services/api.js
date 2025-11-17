import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/profile'),
  updateDisplayName: (displayName) => api.put('/auth/profile/display-name', { displayName }),
};

// Game API
export const gameAPI = {
  startGame: (betAmount) => api.post('/game/start', { betAmount }),
  hit: (gameId) => api.post(`/game/${gameId}/hit`),
  stand: (gameId) => api.post(`/game/${gameId}/stand`),
  getHistory: (limit = 10, offset = 0) => api.get(`/game/history?limit=${limit}&offset=${offset}`),
};

// Health check
export const healthCheck = () => api.get('/health');

export default api;