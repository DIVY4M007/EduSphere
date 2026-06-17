import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap, LayoutDashboard, Users, UserCog, BookOpen, ClipboardCheck, FileSpreadsheet, Wallet, Megaphone, Bot, Settings, ChevronLeft, Building2, Library, Bus, Hotel, Boxes, Briefcase } from 'lucide-react';
import { cn } from '@/lib/utils';
import { hasRole, useAuthStore, ROLE } from '@/store/auth';

const groups = [
  { label: 'Core', items: [
    { to: '/app/dashboard', icon: LayoutDashboard, label: 'Dashboard', testId: 'dashboard' },
    { to: '/app/students', icon: Users, label: 'Students', testId: 'students', anyRole: [ROLE.SUPER_ADMIN, ROLE.PRINCIPAL, ROLE.VICE_PRINCIPAL, ROLE.ADMIN, ROLE.TEACHER, ROLE.CLASS_TEACHER, ROLE.EXAM_CONTROLLER, ROLE.ACCOUNTANT, ROLE.RECEPTIONIST] },
    { to: '/app/staff', icon: UserCog, label: 'Staff', testId: 'staff', anyRole: [ROLE.SUPER_ADMIN, ROLE.PRINCIPAL, ROLE.VICE_PRINCIPAL, ROLE.ADMIN, ROLE.HR, ROLE.PAYROLL_OFFICER] },
  ]},
  { label: 'Academics', items: [
    { to: '/app/academics', icon: BookOpen, label: 'Academics', testId: 'academics', anyRole: [ROLE.SUPER_ADMIN, ROLE.PRINCIPAL, ROLE.VICE_PRINCIPAL, ROLE.ADMIN, ROLE.TEACHER, ROLE.CLASS_TEACHER, ROLE.EXAM_CONTROLLER] },
    { to: '/app/attendance', icon: ClipboardCheck, label: 'Attendance', testId: 'attendance' },
    { to: '/app/exams', icon: FileSpreadsheet, label: 'Examinations', testId: 'exams' },
  ]},
  { label: 'Finance', items: [
    { to: '/app/fees', icon: Wallet, label: 'Fees', testId: 'fees', anyRole: [ROLE.SUPER_ADMIN, ROLE.PRINCIPAL, ROLE.VICE_PRINCIPAL, ROLE.ADMIN, ROLE.ACCOUNTANT, ROLE.PARENT, ROLE.STUDENT] },
  ]},
  { label: 'Communication', items: [
    { to: '/app/announcements', icon: Megaphone, label: 'Announcements', testId: 'announcements' },
    { to: '/app/ai', icon: Bot, label: 'AI Assistant', testId: 'ai' },
  ]},
  { label: 'Coming Soon', items: [
    { to: '#', icon: Library, label: 'Library', disabled: true },
    { to: '#', icon: Bus, label: 'Transport', disabled: true },
    { to: '#', icon: Hotel, label: 'Hostel', disabled: true },
    { to: '#', icon: Boxes, label: 'Inventory', disabled: true },
    { to: '#', icon: Briefcase, label: 'HR / Payroll', disabled: true },
  ]},
  { label: 'Admin', items: [
    { to: '/app/super/tenants', icon: Building2, label: 'Tenants', testId: 'tenants', anyRole: [ROLE.SUPER_ADMIN] },
    { to: '/app/settings', icon: Settings, label: 'Settings', testId: 'settings', anyRole: [ROLE.SUPER_ADMIN, ROLE.SCHOOL_OWNER, ROLE.PRINCIPAL, ROLE.ADMIN] },
  ]},
];

export function Sidebar({ collapsed, onToggle }) {
  const user = useAuthStore((s) => s.user);
  const tenant = useAuthStore((s) => s.tenant);
  return (
    <aside
      data-testid="app-shell-sidebar"
      className={cn('glass border-r flex flex-col transition-[width] duration-200 ease-out', collapsed ? 'w-[72px]' : 'w-[260px]')}
      style={{ borderColor: 'hsl(var(--glass-border))' }}
    >
      <div className="h-14 flex items-center gap-2 px-4 border-b" style={{ borderColor: 'hsl(var(--glass-border))' }}>
        <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground grid place-items-center shrink-0">
          <GraduationCap className="w-4 h-4" />
        </div>
        {!collapsed && (
          <div className="flex flex-col leading-tight">
            <span className="font-display text-sm font-semibold">EduSphere</span>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{tenant?.code || 'ERP'}</span>
          </div>
        )}
        <button data-testid="sidebar-collapse-button" onClick={onToggle} className={cn('ml-auto h-8 w-8 rounded-lg hover:bg-accent/60 grid place-items-center', collapsed && 'rotate-180')} aria-label="toggle sidebar">
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto scrollbar-thin py-3 px-2 space-y-4">
        {groups.map((g) => {
          const visible = g.items.filter((i) => i.disabled || !i.anyRole || hasRole(user, ...i.anyRole));
          if (!visible.length) return null;
          return (
            <div key={g.label}>
              {!collapsed && <div className="px-3 text-[10px] uppercase tracking-wider text-muted-foreground mb-1">{g.label}</div>}
              <ul className="space-y-0.5">
                {visible.map((i) => (
                  <li key={i.label}>
                    {i.disabled ? (
                      <div className={cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground cursor-not-allowed')}>
                        <i.icon className="w-4 h-4 shrink-0" />
                        {!collapsed && <span>{i.label}</span>}
                        {!collapsed && <span className="ml-auto text-[9px] uppercase tracking-wider rounded-full border border-border px-1.5 py-0.5">Next</span>}
                      </div>
                    ) : (
                      <NavLink
                        to={i.to}
                        data-testid={i.testId ? `sidebar-nav-item-${i.testId}` : undefined}
                        className={({ isActive }) => cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--focus))]',
                          isActive ? 'bg-accent text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <i.icon className="w-4 h-4 shrink-0" />
                        {!collapsed && <span>{i.label}</span>}
                      </NavLink>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
