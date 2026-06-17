import React from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function PageHeader({ title, description, actions, testId }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5" data-testid={testId}>
      <div>
        <h1 className="text-2xl md:text-[28px] font-display font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div data-testid="empty-state" className="rounded-xl border bg-card p-10 flex flex-col items-center text-center">
      {Icon && <div className="h-12 w-12 rounded-xl bg-accent/60 grid place-items-center mb-3"><Icon className="w-5 h-5 text-foreground" /></div>}
      <div className="font-medium">{title}</div>
      {description && <div className="text-sm text-muted-foreground mt-1 max-w-md">{description}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const map = {
    paid: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20',
    partial: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20',
    unpaid: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/20',
    active: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20',
    inactive: 'bg-muted text-muted-foreground border border-border',
    P: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20',
    A: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/20',
    L: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20',
    planned: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/20',
  };
  return (
    <span data-testid={`status-badge-${status}`}
      className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium', map[status] || map.inactive)}>
      {status}
    </span>
  );
}
