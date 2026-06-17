import React from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';

export function KpiCard({ label, value, delta, testId, sparkData, accent = 'primary' }) {
  return (
    <Card data-testid={testId} className="rounded-xl p-4 sm:p-5 border bg-card/90">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="mt-1 text-2xl md:text-3xl font-semibold tracking-tight tabular-nums font-display">{value}</div>
          {delta != null && <div className={cn('mt-1 text-xs', String(delta).startsWith('-') ? 'text-rose-500' : 'text-emerald-600')}>{delta}</div>}
        </div>
        {sparkData && (
          <div className="h-12 w-24">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkData}>
                <defs>
                  <linearGradient id={`g-${testId}`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={`hsl(var(--chart-1))`} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={`hsl(var(--chart-1))`} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area dataKey="v" stroke={`hsl(var(--chart-1))`} fill={`url(#g-${testId})`} strokeWidth={2} type="monotone" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Card>
  );
}
