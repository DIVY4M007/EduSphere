import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api/v1`;

export const api = axios.create({ baseURL: API });

let inMemoryAccess = null;
let inMemoryRefresh = null;
let inMemoryTenant = null;

export const auth = {
  setTokens(access, refresh) {
    inMemoryAccess = access; inMemoryRefresh = refresh;
    if (access) localStorage.setItem('es.access', access); else localStorage.removeItem('es.access');
    if (refresh) localStorage.setItem('es.refresh', refresh); else localStorage.removeItem('es.refresh');
  },
  getAccess() { return inMemoryAccess || localStorage.getItem('es.access'); },
  getRefresh() { return inMemoryRefresh || localStorage.getItem('es.refresh'); },
  setTenantOverride(tid) { inMemoryTenant = tid; if (tid) localStorage.setItem('es.xtenant', tid); else localStorage.removeItem('es.xtenant'); },
  getTenantOverride() { return inMemoryTenant || localStorage.getItem('es.xtenant'); },
  clear() { this.setTokens(null, null); this.setTenantOverride(null); localStorage.removeItem('es.user'); },
};

api.interceptors.request.use((cfg) => {
  const token = auth.getAccess();
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  const xt = auth.getTenantOverride();
  if (xt) cfg.headers['X-Tenant-Id'] = xt;
  return cfg;
});

let refreshing = null;
api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config || {};
    if (error.response?.status === 401 && !original._retry && auth.getRefresh() && !original.url?.includes('/auth/')) {
      original._retry = true;
      if (!refreshing) {
        refreshing = axios.post(`${API}/auth/refresh`, { refresh_token: auth.getRefresh() })
          .then((r) => { auth.setTokens(r.data.access_token, r.data.refresh_token); return r.data.access_token; })
          .catch((e) => { auth.clear(); throw e; })
          .finally(() => { refreshing = null; });
      }
      try {
        const newToken = await refreshing;
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return api.request(original);
      } catch (_) { /* falls through */ }
    }
    return Promise.reject(error);
  }
);

export const ApiPaths = {
  login: '/auth/login', me: '/auth/me', logout: '/auth/logout',
  students: '/students', staff: '/staff',
  academicYears: '/academics/years', classes: '/academics/classes', sections: '/academics/sections', subjects: '/academics/subjects',
  attendanceMark: '/attendance/mark', attendanceByDate: '/attendance/by-date', attendanceSummary: '/attendance/summary', studentAttendance: (sid) => `/attendance/student/${sid}`,
  exams: '/exams', examSubjects: '/exams/subjects', marks: '/exams/marks', studentResults: (sid) => `/exams/results/student/${sid}`,
  feeCategories: '/fees/categories', invoices: '/fees/invoices', outstanding: '/fees/outstanding',
  paymentsCheckout: '/payments/checkout', paymentsStatus: (sid) => `/payments/status/${sid}`,
  announcements: '/announcements',
  dashboardOverview: '/dashboard/overview', dashboardMySummary: '/dashboard/my-summary',
  importsTplStudents: '/imports/templates/students', importsStudentsPreview: '/imports/students/preview', importsStudentsCommit: '/imports/students/commit',
  settingsTenant: '/settings/tenant',
  users: '/users',
  tenants: '/tenants',
  aiChat: '/ai/chat', aiInsights: '/ai/insights/dashboard', aiGenQp: '/ai/generate/question-paper',
};
