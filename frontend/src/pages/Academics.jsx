import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { PageHeader, EmptyState } from '@/components/common/Common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, BookOpen } from 'lucide-react';
import { toast } from 'sonner';

export default function Academics() {
  return (
    <div className="space-y-5" data-testid="page-academics">
      <PageHeader title="Academics" description="Years, classes, sections, and subjects." />
      <Tabs defaultValue="years">
        <TabsList>
          <TabsTrigger data-testid="tab-years" value="years">Years</TabsTrigger>
          <TabsTrigger data-testid="tab-classes" value="classes">Classes</TabsTrigger>
          <TabsTrigger data-testid="tab-sections" value="sections">Sections</TabsTrigger>
          <TabsTrigger data-testid="tab-subjects" value="subjects">Subjects</TabsTrigger>
        </TabsList>
        <TabsContent value="years"><YearsTab /></TabsContent>
        <TabsContent value="classes"><ClassesTab /></TabsContent>
        <TabsContent value="sections"><SectionsTab /></TabsContent>
        <TabsContent value="subjects"><SubjectsTab /></TabsContent>
      </Tabs>
    </div>
  );
}

function YearsTab() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['years'], queryFn: async () => (await api.get(ApiPaths.academicYears)).data });
  const [f, setF] = useState({ name: '', start_date: '', end_date: '', is_active: true });
  const create = useMutation({ mutationFn: async (p) => (await api.post(ApiPaths.academicYears, p)).data, onSuccess: () => { qc.invalidateQueries({ queryKey: ['years'] }); toast.success('Saved'); setF({ name: '', start_date: '', end_date: '', is_active: true }); }, onError: (e) => toast.error(e.response?.data?.detail || 'Failed') });
  return (
    <Card className="p-5 mt-3">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <div><Label>Name</Label><Input data-testid="year-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="2025-26" /></div>
        <div><Label>Start</Label><Input data-testid="year-start" type="date" value={f.start_date} onChange={(e) => setF({ ...f, start_date: e.target.value })} /></div>
        <div><Label>End</Label><Input data-testid="year-end" type="date" value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} /></div>
        <Button data-testid="year-create" onClick={() => create.mutate(f)} disabled={!f.name}><Plus className="w-4 h-4 mr-2" /> Add year</Button>
      </div>
      <div className="mt-4 divide-y border rounded-lg">
        {(data || []).map((y) => (
          <div key={y.id} className="p-3 flex items-center justify-between text-sm" data-testid={`year-${y.id}`}>
            <div><div className="font-medium">{y.name}</div><div className="text-xs text-muted-foreground">{y.start_date} → {y.end_date}</div></div>
            {y.is_active && <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">Active</span>}
          </div>
        ))}
        {(!data || !data.length) && <div className="p-6"><EmptyState icon={BookOpen} title="No academic years" description="Add the current academic year to start." /></div>}
      </div>
    </Card>
  );
}

function ClassesTab() {
  const qc = useQueryClient();
  const { data: years } = useQuery({ queryKey: ['years'], queryFn: async () => (await api.get(ApiPaths.academicYears)).data });
  const activeYear = (years || []).find((y) => y.is_active) || years?.[0];
  const { data } = useQuery({ enabled: !!activeYear, queryKey: ['classes', activeYear?.id], queryFn: async () => (await api.get(ApiPaths.classes, { params: { academic_year_id: activeYear.id } })).data });
  const [name, setName] = useState('');
  const create = useMutation({ mutationFn: async (p) => (await api.post(ApiPaths.classes, p)).data, onSuccess: () => { qc.invalidateQueries({ queryKey: ['classes'] }); setName(''); toast.success('Class added'); } });
  const del = useMutation({ mutationFn: async (id) => (await api.delete(`${ApiPaths.classes}/${id}`)).data, onSuccess: () => qc.invalidateQueries({ queryKey: ['classes'] }) });
  return (
    <Card className="p-5 mt-3">
      {!activeYear ? <div className="text-sm text-muted-foreground">Create an academic year first.</div> : (
        <>
          <div className="flex items-end gap-3"><div><Label>Class name</Label><Input data-testid="class-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Grade 8" /></div><Button data-testid="class-create" onClick={() => create.mutate({ academic_year_id: activeYear.id, name, order: (data || []).length })} disabled={!name}><Plus className="w-4 h-4 mr-2" /> Add</Button></div>
          <div className="mt-4 divide-y border rounded-lg">
            {(data || []).map((c) => (
              <div key={c.id} className="p-3 flex items-center justify-between text-sm" data-testid={`class-${c.id}`}>
                <div className="font-medium">{c.name}</div>
                <Button size="sm" variant="ghost" onClick={() => del.mutate(c.id)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            ))}
            {(!data || !data.length) && <div className="p-6"><EmptyState icon={BookOpen} title="No classes" description="Add the classes you offer (e.g., Grade 1–12)." /></div>}
          </div>
        </>
      )}
    </Card>
  );
}

function SectionsTab() {
  const qc = useQueryClient();
  const { data: classes } = useQuery({ queryKey: ['classes-all'], queryFn: async () => (await api.get(ApiPaths.classes)).data });
  const [classId, setClassId] = useState('');
  const [name, setName] = useState('');
  const { data } = useQuery({ enabled: !!classId, queryKey: ['sections', classId], queryFn: async () => (await api.get(ApiPaths.sections, { params: { class_id: classId } })).data });
  const create = useMutation({ mutationFn: async (p) => (await api.post(ApiPaths.sections, p)).data, onSuccess: () => { qc.invalidateQueries({ queryKey: ['sections', classId] }); setName(''); toast.success('Section added'); } });
  return (
    <Card className="p-5 mt-3">
      <div className="flex flex-wrap items-end gap-3">
        <div><Label>Class</Label>
          <select data-testid="section-class-select" className="h-10 px-3 rounded-md border bg-background" value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Select class…</option>
            {(classes || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div><Label>Section</Label><Input data-testid="section-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="A" /></div>
        <Button data-testid="section-create" disabled={!classId || !name} onClick={() => create.mutate({ class_id: classId, name })}><Plus className="w-4 h-4 mr-2" /> Add</Button>
      </div>
      <div className="mt-4 divide-y border rounded-lg">
        {(data || []).map((s) => <div key={s.id} className="p-3 text-sm" data-testid={`section-${s.id}`}>{s.name}</div>)}
        {(!classId || !data || !data.length) && <div className="p-6"><EmptyState icon={BookOpen} title="No sections" description="Select a class and add sections (e.g., A, B, C)." /></div>}
      </div>
    </Card>
  );
}

function SubjectsTab() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['subjects'], queryFn: async () => (await api.get(ApiPaths.subjects)).data });
  const [name, setName] = useState(''); const [code, setCode] = useState('');
  const create = useMutation({ mutationFn: async (p) => (await api.post(ApiPaths.subjects, p)).data, onSuccess: () => { qc.invalidateQueries({ queryKey: ['subjects'] }); setName(''); setCode(''); toast.success('Added'); } });
  return (
    <Card className="p-5 mt-3">
      <div className="flex items-end gap-3"><div><Label>Name</Label><Input data-testid="subject-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Mathematics" /></div><div><Label>Code</Label><Input data-testid="subject-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="MATH" /></div><Button data-testid="subject-create" disabled={!name} onClick={() => create.mutate({ name, code })}><Plus className="w-4 h-4 mr-2" /> Add</Button></div>
      <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-2">
        {(data || []).map((s) => <div key={s.id} className="p-3 rounded-lg border text-sm" data-testid={`subject-${s.id}`}><div className="font-medium">{s.name}</div><div className="text-xs text-muted-foreground font-mono">{s.code}</div></div>)}
      </div>
      {(!data || !data.length) && <div className="p-6"><EmptyState icon={BookOpen} title="No subjects" description="Add subjects taught at your school." /></div>}
    </Card>
  );
}
