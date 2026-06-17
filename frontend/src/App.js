import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import AppShell from '@/components/layout/AppShell';
import { RoleGuard } from '@/components/RoleGuard';
import { ROLE } from '@/store/auth';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Students from '@/pages/Students';
import StudentDetail from '@/pages/StudentDetail';
import Staff from '@/pages/Staff';
import Academics from '@/pages/Academics';
import Attendance from '@/pages/Attendance';
import Exams from '@/pages/Exams';
import Fees from '@/pages/Fees';
import InvoiceDetail from '@/pages/InvoiceDetail';
import PaySuccess from '@/pages/PaySuccess';
import Announcements from '@/pages/Announcements';
import AIPage from '@/pages/AIPage';
import Settings from '@/pages/Settings';
import Tenants from '@/pages/Tenants';
import '@/App.css';
import { useEffect } from 'react';
import { useTheme } from '@/hooks/useTheme';

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30000, refetchOnWindowFocus: false } } });

function ThemeMount() { useTheme(); return null; }

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <ThemeMount />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Navigate to="/app/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="students" element={<Students />} />
            <Route path="students/:id" element={<StudentDetail />} />
            <Route path="staff" element={<RoleGuard anyRole={[ROLE.SUPER_ADMIN, ROLE.PRINCIPAL, ROLE.VICE_PRINCIPAL, ROLE.ADMIN, ROLE.HR, ROLE.PAYROLL_OFFICER]}><Staff /></RoleGuard>} />
            <Route path="academics" element={<RoleGuard anyRole={[ROLE.SUPER_ADMIN, ROLE.PRINCIPAL, ROLE.VICE_PRINCIPAL, ROLE.ADMIN, ROLE.TEACHER, ROLE.CLASS_TEACHER, ROLE.EXAM_CONTROLLER]}><Academics /></RoleGuard>} />
            <Route path="attendance" element={<Attendance />} />
            <Route path="exams" element={<Exams />} />
            <Route path="fees" element={<Fees />} />
            <Route path="fees/invoices/:id" element={<InvoiceDetail />} />
            <Route path="fees/pay/success" element={<PaySuccess />} />
            <Route path="announcements" element={<Announcements />} />
            <Route path="ai" element={<AIPage />} />
            <Route path="settings" element={<RoleGuard anyRole={[ROLE.SUPER_ADMIN, ROLE.SCHOOL_OWNER, ROLE.PRINCIPAL, ROLE.ADMIN]}><Settings /></RoleGuard>} />
            <Route path="super/tenants" element={<RoleGuard anyRole={[ROLE.SUPER_ADMIN]}><Tenants /></RoleGuard>} />
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors closeButton position="top-right" />
    </QueryClientProvider>
  );
}
