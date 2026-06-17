import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { PageHeader, EmptyState, StatusBadge } from '@/components/common/Common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ClipboardCheck, Save, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

export default function Attendance() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const { data: classes } = useQuery({ queryKey: ['classes-all'], queryFn: async () => (await api.get(ApiPaths.classes)).data });
  const [classId, setClassId] = useState('');
  const { data: sections } = useQuery({ enabled: !!classId, queryKey: ['sections', classId], queryFn: async () => (await api.get(ApiPaths.sections, { params: { class_id: classId } })).data });
  const [sectionId, setSectionId] = useState('');
  const { data: students, refetch: refetchStudents } = useQuery({
    enabled: !!classId, queryKey: ['students-attend', classId, sectionId],
    queryFn: async () => (await api.get(ApiPaths.students, { params: { class_id: classId, section_id: sectionId || undefined, limit: 500 } })).data,
  });
  const { data: existing, refetch: refetchExisting } = useQuery({
    enabled: !!classId && !!date, queryKey: ['attendance', date, classId, sectionId],
    queryFn: async () => (await api.get(ApiPaths.attendanceByDate, { params: { date, class_id: classId, section_id: sectionId || undefined } })).data,
  });
  const [map, setMap] = useState({});
  useEffect(() => {
    const m = {};
    (existing?.entries || []).forEach((e) => { m[e.student_id] = e.status; });
    setMap(m);
  }, [existing]);
  const stuList = students?.items || [];
  const counts = useMemo(() => {
    const c = { P: 0, A: 0, L: 0, U: 0 };
    stuList.forEach((s) => { const v = map[s.id]; if (v) c[v] = (c[v] || 0) + 1; else c.U++; });
    return c;
  }, [stuList, map]);
  const setAll = (val) => { const m = {}; stuList.forEach((s) => { m[s.id] = val; }); setMap(m); };
  const save = async () => {
    if (!classId) return toast.error('Select class');
    const entries = stuList.map((s) => ({ student_id: s.id, status: map[s.id] || 'A' }));
    try {
      await api.post(ApiPaths.attendanceMark, { date, class_id: classId, section_id: sectionId || null, period: null, entries });
      toast.success('Attendance saved');
      refetchExisting();
    } catch (e) { toast.error(e.response?.data?.detail || 'Save failed'); }
  };
  return (
    <div className="space-y-5" data-testid="page-attendance">
      <PageHeader title="Attendance" description="Mark and review daily attendance."
        actions={<><Button data-testid="att-bulk-present" variant="outline" onClick={() => setAll('P')}>All present</Button><Button data-testid="att-bulk-clear" variant="ghost" onClick={() => setMap({})}><RefreshCw className="w-4 h-4 mr-2" /> Clear</Button><Button data-testid="att-save" onClick={save}><Save className="w-4 h-4 mr-2" /> Save</Button></>} />
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div><Label>Date</Label><Input data-testid="att-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" /></div>
          <div><Label>Class</Label>
            <select data-testid="att-class" className="h-10 px-3 rounded-md border bg-background" value={classId} onChange={(e) => { setClassId(e.target.value); setSectionId(''); }}>
              <option value="">Select class…</option>
              {(classes || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <div><Label>Section</Label>
            <select data-testid="att-section" className="h-10 px-3 rounded-md border bg-background" value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
              <option value="">All sections</option>
              {(sections || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select></div>
          <div className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
            <span>P: <b className="text-emerald-600">{counts.P}</b></span>
            <span>A: <b className="text-rose-600">{counts.A}</b></span>
            <span>L: <b className="text-amber-600">{counts.L}</b></span>
            <span>U: <b>{counts.U}</b></span>
          </div>
        </div>
      </Card>
      <Card className="p-0">
        <div className="rounded-xl overflow-hidden">
          <table className="w-full text-sm" data-testid="attendance-grid">
            <thead className="bg-card border-b">
              <tr className="text-xs uppercase tracking-wider text-muted-foreground"><th className="text-left p-3">Roll</th><th className="text-left p-3">Name</th><th className="text-left p-3">Status</th></tr>
            </thead>
            <tbody>
              {stuList.map((s) => (
                <tr key={s.id} className="border-t hover:bg-accent/40" data-testid={`attendance-row-${s.id}`}>
                  <td className="p-3 font-mono text-xs">{s.roll_no || '—'}</td>
                  <td className="p-3 font-medium">{s.first_name} {s.last_name}<div className="text-xs text-muted-foreground font-mono">{s.admission_no}</div></td>
                  <td className="p-3">
                    <ToggleGroup type="single" value={map[s.id] || ''} onValueChange={(v) => setMap({ ...map, [s.id]: v })}>
                      <ToggleGroupItem data-testid={`att-toggle-${s.id}-P`} value="P" className="data-[state=on]:bg-emerald-500/15 data-[state=on]:text-emerald-700">P</ToggleGroupItem>
                      <ToggleGroupItem data-testid={`att-toggle-${s.id}-A`} value="A" className="data-[state=on]:bg-rose-500/15 data-[state=on]:text-rose-700">A</ToggleGroupItem>
                      <ToggleGroupItem data-testid={`att-toggle-${s.id}-L`} value="L" className="data-[state=on]:bg-amber-500/15 data-[state=on]:text-amber-700">L</ToggleGroupItem>
                    </ToggleGroup>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!classId || stuList.length === 0) && <div className="p-6"><EmptyState icon={ClipboardCheck} title={!classId ? 'Pick a class to begin' : 'No students in this class yet'} description="Sections are optional." /></div>}
        </div>
      </Card>
    </div>
  );
}
