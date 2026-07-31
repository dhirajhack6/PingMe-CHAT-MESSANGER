import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  withCredentials: true,
});

// Interceptor to inject JWT token automatically if stored
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('chat-accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  // Set device ID header
  let deviceId = localStorage.getItem('chat-deviceId');
  if (!deviceId) {
    deviceId = Math.random().toString(36).substring(2) + Date.now().toString(36);
    localStorage.setItem('chat-deviceId', deviceId);
  }
  config.headers['x-device-id'] = deviceId;
  
  return config;
});

export default api;
