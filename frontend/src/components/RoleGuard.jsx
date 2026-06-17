import React from 'react';
import { useAuthStore, hasRole } from '@/store/auth';
import { Navigate, useLocation } from 'react-router-dom';

export function RoleGuard({ anyRole, children }) {
  const user = useAuthStore((s) => s.user);
  const loc = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (anyRole && !hasRole(user, ...anyRole)) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="text-3xl font-display font-semibold">403</div>
        <p className="text-muted-foreground mt-2">You don't have access to this page.</p>
      </div>
    );
  }
  return children;
}
