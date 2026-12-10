import axios from 'axios';

const API_BASE_URL = '/api';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every request if available
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  login: async (username, password) => {
    try {
      const res = await client.post('/auth/login', { username, password });
      return res.data;
    } catch (err) {
      if (err.response) throw new Error(err.response.data.error || 'Kirish xatosi');
      throw new Error('Server bilan aloqa o\'rnatilmadi');
    }
  },

  getMe: async () => {
    const res = await client.get('/auth/me');
    return res.data.admin;
  },

  changePassword: async (oldPassword, newPassword) => {
    try {
      const res = await client.post('/auth/change-password', { oldPassword, newPassword });
      return res.data;
    } catch (err) {
      if (err.response) throw new Error(err.response.data.error || "Parolni o'zgartirishda xatolik");
      throw new Error("Server bilan aloqa o'rnatilmadi");
    }
  },

  getStats: async () => {
    const res = await client.get('/stats');
    return res.data.data;
  },

  getAppeals: async (params = {}) => {
    const res = await client.get('/appeals', { params });
    return res.data;
  },

  getAppealDetail: async (id) => {
    const res = await client.get(`/appeals/${id}`);
    return res.data.data;
  },

  updateStatus: async (id, status, admin_notes) => {
    const res = await client.patch(`/appeals/${id}/status`, { status, admin_notes });
    return res.data;
  },

  sendReply: async (id, message) => {
    const res = await client.post(`/appeals/${id}/reply`, { message });
    return res.data;
  },

  getFaculties: async () => {
    const res = await client.get('/deans/faculties');
    return res.data.data;
  },

  getDeans: async () => {
    const res = await client.get('/deans');
    return res.data.data;
  },

  updateDean: async (id, payload) => {
    try {
      const res = await client.put(`/deans/${id}`, payload);
      return res.data;
    } catch (err) {
      if (err.response) throw new Error(err.response.data.error || "Dekan ma'lumotlarini saqlashda xatolik");
      throw new Error("Server bilan aloqa o'rnatilmadi");
    }
  },

  getLogs: async (params = {}) => {
    const res = await client.get('/logs', { params });
    return res.data.data;
  }
};
