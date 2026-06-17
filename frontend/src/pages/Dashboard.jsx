import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { useAuthStore, hasRole, ROLE } from '@/store/auth';
import { PageHeader } from '@/components/common/Common';
import { KpiCard } from '@/components/common/KpiCard';
import { Card } from '@/components/ui/card';
import { Bot, GraduationCap, Users, ClipboardCheck, Wallet, BookOpen, Sparkles, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const isPrivileged = hasRole(user, ROLE.SUPER_ADMIN, ROLE.PRINCIPAL, ROLE.VICE_PRINCIPAL, ROLE.ADMIN, ROLE.ACCOUNTANT, ROLE.HR);
  const nav = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ['dashboardOverview'],
    queryFn: async () => (await api.get(ApiPaths.dashboardOverview)).data,
    enabled: isPrivileged,
  });
  const { data: my } = useQuery({
    queryKey: ['mySummary'],
    queryFn: async () => (await api.get(ApiPaths.dashboardMySummary)).data,
    enabled: !isPrivileged,
  });
  const k = data?.kpis || {};
  const trend = (data?.attendance_trend || []).map((d) => ({ ...d, v: d.percentage }));
  return (
    <div className="space-y-6" data-testid="page-dashboard">
      <PageHeader
        title={`Welcome back, ${user?.first_name || ''}`}
        description={isPrivileged ? "Here's what's happening at your school today." : "Your personal overview."}
        actions={<Button data-testid="open-ai-btn" variant="outline" onClick={() => nav('/app/ai')}><Bot className="w-4 h-4 mr-2" /> Ask AI</Button>}
      />
      {isPrivileged ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard testId="kpi-students" label="Students" value={k.students ?? '—'} sparkData={[{v:4},{v:5},{v:6},{v:7},{v:8}]} />
            <KpiCard testId="kpi-staff" label="Staff" value={k.staff ?? '—'} sparkData={[{v:3},{v:3},{v:4},{v:4},{v:5}]} />
            <KpiCard testId="kpi-attendance" label="Attendance %" value={`${k.attendance_pct ?? 0}%`} sparkData={trend.slice(-7)} />
            <KpiCard testId="kpi-outstanding" label="Outstanding Fees" value={`$${(k.fee_outstanding ?? 0).toLocaleString()}`} sparkData={[{v:2},{v:4},{v:3},{v:5},{v:6}]} />
          </div>
          <div className="grid grid-cols-12 gap-4">
            <Card className="col-span-12 lg:col-span-8 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="font-display font-semibold">Attendance trend</div>
                  <div className="text-xs text-muted-foreground">Last 14 days</div>
                </div>
              </div>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend}>
                    <defs>
                      <linearGradient id="att" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
                    <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} domain={[0, 100]} />
                    <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                    <Area type="monotone" dataKey="percentage" stroke="hsl(var(--chart-1))" fill="url(#att)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <div className="col-span-12 lg:col-span-4 space-y-4">
              <AIInsightCard />
              <Card className="p-5">
                <div className="flex items-center gap-2 mb-3"><GraduationCap className="w-4 h-4 text-primary" /><div className="font-display font-semibold">Recent announcements</div></div>
                <ul className="space-y-2">
                  {(data?.announcements || []).slice(0,4).map((a) => (
                    <li key={a.id} className="text-sm">
                      <div className="font-medium line-clamp-1">{a.title}</div>
                      <div className="text-xs text-muted-foreground line-clamp-2">{a.body}</div>
                    </li>
                  ))}
                  {(!data?.announcements || data.announcements.length === 0) && <li className="text-sm text-muted-foreground">No announcements yet.</li>}
                </ul>
              </Card>
            </div>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-12 gap-4">
          <Card className="col-span-12 lg:col-span-8 p-5">
            <div className="font-display font-semibold mb-2">Your profile</div>
            {my?.student ? (
              <div className="text-sm space-y-1">
                <div><span className="text-muted-foreground">Name:</span> {my.student.first_name} {my.student.last_name}</div>
                <div><span className="text-muted-foreground">Admission No:</span> {my.student.admission_no}</div>
                <div><span className="text-muted-foreground">Class:</span> {my.student.class_id || '—'}</div>
              </div>
            ) : <div className="text-sm text-muted-foreground">No linked student record found.</div>}
          </Card>
          <div className="col-span-12 lg:col-span-4"><AIInsightCard /></div>
        </div>
      )}
    </div>
  );
}

function AIInsightCard() {
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState(null);
  const generate = async () => {
    setLoading(true);
    try {
      const r = await api.post(ApiPaths.aiInsights, { context: '' });
      let parsed = r.data.raw;
      try { const j = JSON.parse(r.data.raw); if (Array.isArray(j)) parsed = j; } catch (_) {}
      setInsights(parsed);
    } catch (e) { setInsights(['AI temporarily unavailable']); }
    setLoading(false);
  };
  return (
    <Card data-testid="ai-insight-card" className="glass relative overflow-hidden p-5 border" style={{ borderColor: 'hsl(var(--glass-border))' }}>
      <div className="flex items-center gap-2 mb-1"><Sparkles className="w-4 h-4 text-primary" /><div className="font-display font-semibold">AI Insights</div></div>
      <p className="text-xs text-muted-foreground">Quick, tenant-scoped suggestions powered by your data.</p>
      <div className="mt-3">
        {Array.isArray(insights) ? (
          <ul className="space-y-2">{insights.slice(0,3).map((t, i) => <li key={i} className="text-sm flex gap-2"><AlertCircle className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" /><span>{String(t)}</span></li>)}</ul>
        ) : insights ? <pre className="text-xs whitespace-pre-wrap text-muted-foreground">{String(insights)}</pre> : <div className="text-sm text-muted-foreground">No insights generated yet.</div>}
      </div>
      <Button data-testid="ai-generate-insights" size="sm" className="mt-4" onClick={generate} disabled={loading}>
        {loading ? 'Thinking...' : 'Generate insights'}
      </Button>
    </Card>
  );
}
