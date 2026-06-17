import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { PageHeader, StatusBadge } from '@/components/common/Common';
import { ChevronLeft, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function StudentDetail() {
  const { id } = useParams();
  const { data: s } = useQuery({
    queryKey: ['student', id],
    queryFn: async () => (await api.get(`${ApiPaths.students}/${id}`)).data,
  });
  const { data: att } = useQuery({
    queryKey: ['student-attendance', id], enabled: !!id,
    queryFn: async () => (await api.get(ApiPaths.studentAttendance(id))).data,
  });
  const { data: res } = useQuery({
    queryKey: ['student-results', id], enabled: !!id,
    queryFn: async () => (await api.get(ApiPaths.studentResults(id))).data,
  });
  if (!s) return null;
  return (
    <div className="space-y-5" data-testid="page-student-detail">
      <PageHeader title={`${s.first_name} ${s.last_name}`} description={`Admission ${s.admission_no}`}
        actions={<Link to="/app/students"><Button variant="outline"><ChevronLeft className="w-4 h-4 mr-1" /> Back</Button></Link>} />
      <div className="grid grid-cols-12 gap-4">
        <Card className="col-span-12 md:col-span-4 p-5">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Identity</div>
          <div className="space-y-1.5 text-sm">
            <Row k="Admission No" v={s.admission_no} mono />
            <Row k="Roll No" v={s.roll_no} />
            <Row k="Gender" v={s.gender} />
            <Row k="DOB" v={s.dob} />
            <Row k="Status" v={<StatusBadge status={s.status || 'active'} />} />
          </div>
          <div className="mt-4 rounded-lg border p-4 flex items-center gap-3 bg-accent/30">
            <QrCode className="w-8 h-8" />
            <div><div className="text-xs text-muted-foreground">QR ID</div><div className="font-mono text-xs">{s.qr_code || s.admission_no}</div></div>
          </div>
        </Card>
        <Card className="col-span-12 md:col-span-4 p-5">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Attendance</div>
          <div className="text-3xl font-semibold tabular-nums font-display">{att?.percentage ?? 0}%</div>
          <div className="text-sm text-muted-foreground">{att?.present_count ?? 0} / {att?.total ?? 0} present</div>
        </Card>
        <Card className="col-span-12 md:col-span-4 p-5">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Latest Result</div>
          <div className="text-3xl font-semibold tabular-nums font-display">{res?.percentage ?? 0}%</div>
          <div className="text-sm text-muted-foreground">Across {res?.subjects?.length ?? 0} subjects</div>
        </Card>
      </div>
      {res?.subjects?.length > 0 && (
        <Card className="p-5">
          <div className="font-display font-semibold mb-3">Progress card</div>
          <table className="w-full text-sm">
            <thead><tr className="text-xs text-muted-foreground uppercase tracking-wider"><th className="text-left py-1">Subject</th><th className="text-right py-1">Marks</th><th className="text-right py-1">Max</th><th className="text-right py-1">Grade</th></tr></thead>
            <tbody>
              {res.subjects.map((r, i) => (
                <tr key={i} className="border-t"><td className="py-1.5">{r.subject}</td><td className="text-right tabular-nums">{r.marks_obtained}</td><td className="text-right tabular-nums">{r.max_marks}</td><td className="text-right">{r.grade || '—'}</td></tr>
              ))}
              <tr className="border-t font-semibold"><td className="py-2">Total</td><td className="text-right tabular-nums">{res.total_obtained}</td><td className="text-right tabular-nums">{res.total_max}</td><td className="text-right tabular-nums">{res.percentage}%</td></tr>
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
function Row({ k, v, mono }) {
  return <div className="flex items-center justify-between gap-3"><div className="text-muted-foreground">{k}</div><div className={mono ? 'font-mono text-xs' : ''}>{v || '—'}</div></div>;
}
