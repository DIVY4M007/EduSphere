import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, auth, ApiPaths } from '@/lib/api';

export const useAuthStore = create(persist((set, get) => ({
  user: null,
  tenant: null,
  loading: false,
  error: null,
  async login(email, password) {
    set({ loading: true, error: null });
    try {
      const r = await api.post(ApiPaths.login, { email, password });
      auth.setTokens(r.data.access_token, r.data.refresh_token);
      set({ user: r.data.user, tenant: r.data.user?.tenant || null, loading: false });
      try { await get().refreshMe(); } catch (_) { /* ignore */ }
      return r.data.user;
    } catch (e) {
      const msg = e.response?.data?.detail || e.message || 'Login failed';
      set({ loading: false, error: msg });
      throw new Error(msg);
    }
  },
  async refreshMe() {
    try {
      const r = await api.get(ApiPaths.me);
      set({ user: r.data, tenant: r.data.tenant || null });
      return r.data;
    } catch (_) { return null; }
  },
  logout() {
    api.post(ApiPaths.logout).catch(() => {});
    auth.clear();
    set({ user: null, tenant: null });
  },
  setTenantOverride(id) { auth.setTenantOverride(id); },
}), { name: 'es.auth', partialize: (s) => ({ user: s.user, tenant: s.tenant }) }));

export function hasRole(user, ...roles) {
  if (!user) return false;
  const set = new Set(user.roles || []);
  return roles.some((r) => set.has(r));
}

export const ROLE = {
  SUPER_ADMIN: 'SUPER_ADMIN', SCHOOL_OWNER: 'SCHOOL_OWNER', PRINCIPAL: 'PRINCIPAL',
  VICE_PRINCIPAL: 'VICE_PRINCIPAL', ADMIN: 'ADMIN', ACCOUNTANT: 'ACCOUNTANT',
  TEACHER: 'TEACHER', CLASS_TEACHER: 'CLASS_TEACHER', EXAM_CONTROLLER: 'EXAM_CONTROLLER',
  RECEPTIONIST: 'RECEPTIONIST', LIBRARIAN: 'LIBRARIAN', TRANSPORT_MANAGER: 'TRANSPORT_MANAGER',
  HOSTEL_MANAGER: 'HOSTEL_MANAGER', HR: 'HR', PAYROLL_OFFICER: 'PAYROLL_OFFICER',
  PARENT: 'PARENT', STUDENT: 'STUDENT',
};
