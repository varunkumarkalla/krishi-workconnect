// API Client Module for Krishi WorkConnect

const API = {
  getToken: () => localStorage.getItem('krishi_token'),
  setToken: (token) => {
    if (token) localStorage.setItem('krishi_token', token);
    else localStorage.removeItem('krishi_token');
  },

  getCurrentUser: () => {
    try {
      const u = localStorage.getItem('krishi_user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },

  setCurrentUser: (user) => {
    if (user) localStorage.setItem('krishi_user', JSON.stringify(user));
    else localStorage.removeItem('krishi_user');
  },

  async request(endpoint, options = {}) {
    const url = `/api${endpoint}`;
    const token = API.getToken();

    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      method: options.method || 'GET',
      headers,
      ...(options.body ? { body: JSON.stringify(options.body) } : {})
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 401 && !endpoint.startsWith('/auth/login')) {
          // Token expired or invalid
          API.setToken(null);
          API.setCurrentUser(null);
          window.location.reload();
        }
        throw new Error(data.error || `Request failed with status ${response.status}`);
      }

      return data;
    } catch (err) {
      console.error(`[API Error] ${options.method || 'GET'} ${endpoint}:`, err);
      throw err;
    }
  },

  // Auth Endpoints
  auth: {
    async register(data) {
      const res = await API.request('/auth/register', { method: 'POST', body: data });
      if (res.token && res.user) {
        API.setToken(res.token);
        API.setCurrentUser(res.user);
      }
      return res;
    },

    async login(identifier, password) {
      const res = await API.request('/auth/login', {
        method: 'POST',
        body: { identifier, password }
      });
      if (res.token && res.user) {
        API.setToken(res.token);
        API.setCurrentUser(res.user);
      }
      return res;
    },

    async me() {
      const res = await API.request('/auth/me');
      if (res.user) {
        API.setCurrentUser(res.user);
      }
      return res;
    },

    logout() {
      API.setToken(null);
      API.setCurrentUser(null);
      window.location.reload();
    },

    // Demo Logins
    async demoLogin(type) {
      const accounts = {
        'farmer_ramesh': { identifier: '9876543210', password: 'password123' },
        'farmer_venkat': { identifier: '9876543211', password: 'password123' },
        'worker_lakshmi': { identifier: '9876543212', password: 'password123' },
        'worker_raju': { identifier: '9876543213', password: 'password123' }
      };

      const creds = accounts[type];
      if (!creds) throw new Error('Unknown demo account');
      return await API.auth.login(creds.identifier, creds.password);
    }
  },

  // Jobs Endpoints
  jobs: {
    async list(params = {}) {
      const query = new URLSearchParams(params).toString();
      return await API.request(`/jobs${query ? '?' + query : ''}`);
    },

    async getMine() {
      return await API.request('/jobs/mine');
    },

    async getById(id) {
      return await API.request(`/jobs/${id}`);
    },

    async create(jobData) {
      return await API.request('/jobs', { method: 'POST', body: jobData });
    },

    async update(id, jobData) {
      return await API.request(`/jobs/${id}`, { method: 'PUT', body: jobData });
    },

    async cancel(id) {
      return await API.request(`/jobs/${id}`, { method: 'DELETE' });
    },

    async apply(jobId) {
      return await API.request(`/jobs/${jobId}/apply`, { method: 'POST' });
    },

    async confirmWorker(jobId, workerId, status = 'CONFIRMED') {
      return await API.request(`/jobs/${jobId}/confirm-worker`, {
        method: 'POST',
        body: { workerId, status }
      });
    },

    async setAttendance(jobId, workerId, status) {
      return await API.request(`/jobs/${jobId}/attendance`, {
        method: 'POST',
        body: { workerId, status }
      });
    },

    async setPayment(jobId, workerId, status, amount) {
      return await API.request(`/jobs/${jobId}/payment`, {
        method: 'POST',
        body: { workerId, status, amount }
      });
    },

    async complete(jobId) {
      return await API.request(`/jobs/${jobId}/complete`, { method: 'POST' });
    }
  },

  // Worker Specific Endpoints
  worker: {
    async getApplications() {
      return await API.request('/worker/applications');
    },

    async getWorkHistory() {
      return await API.request('/worker/work-history');
    }
  },

  // AI Endpoints
  ai: {
    async createJob(prompt) {
      return await API.request('/ai/create-job', {
        method: 'POST',
        body: { prompt }
      });
    }
  }
};

window.API = API;
