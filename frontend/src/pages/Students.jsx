import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PageHeader, EmptyState, StatusBadge } from '@/components/common/Common';
import { Plus, Search, Users, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore, hasRole, ROLE } from '@/store/auth';

export default function Students() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const user = useAuthStore((s) => s.user);
  const canEdit = hasRole(user, ROLE.SUPER_ADMIN, ROLE.PRINCIPAL, ROLE.VICE_PRINCIPAL, ROLE.ADMIN);
  const [open, setOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [form, setForm] = useState({ admission_no: '', first_name: '', last_name: '', gender: '', dob: '', roll_no: '' });
  const { data, isLoading } = useQuery({
    queryKey: ['students', q],
    queryFn: async () => (await api.get(ApiPaths.students, { params: { q } })).data,
  });
  const create = useMutation({
    mutationFn: async (payload) => (await api.post(ApiPaths.students, payload)).data,
    onSuccess: () => { toast.success('Student added'); qc.invalidateQueries({ queryKey: ['students'] }); setOpen(false); setForm({ admission_no: '', first_name: '', last_name: '', gender: '', dob: '', roll_no: '' }); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed'),
  });
  return (
    <div className="space-y-5" data-testid="page-students">
      <PageHeader title="Students" description="Manage admissions and student profiles."
        actions={canEdit && (
          <div className="flex gap-2">
            <Button data-testid="open-import" variant="outline" onClick={() => setImportOpen(true)}><Upload className="w-4 h-4 mr-2" /> Import</Button>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button data-testid="open-create-student"><Plus className="w-4 h-4 mr-2" /> New student</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[520px]">
                <DialogHeader><DialogTitle>New student</DialogTitle></DialogHeader>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-1"><Label>Admission No</Label><Input data-testid="form-input-admission_no" value={form.admission_no} onChange={(e) => setForm({ ...form, admission_no: e.target.value })} /></div>
                  <div className="col-span-1"><Label>Roll No</Label><Input data-testid="form-input-roll_no" value={form.roll_no} onChange={(e) => setForm({ ...form, roll_no: e.target.value })} /></div>
                  <div className="col-span-1"><Label>First name</Label><Input data-testid="form-input-first_name" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} /></div>
                  <div className="col-span-1"><Label>Last name</Label><Input data-testid="form-input-last_name" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></div>
                  <div className="col-span-1"><Label>Gender</Label><Input data-testid="form-input-gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} placeholder="Male/Female/Other" /></div>
                  <div className="col-span-1"><Label>DOB</Label><Input data-testid="form-input-dob" type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} /></div>
                </div>
                <DialogFooter>
                  <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button data-testid="submit-create-student" onClick={() => create.mutate(form)} disabled={!form.admission_no || !form.first_name || create.isPending}>{create.isPending ? 'Saving...' : 'Save'}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        )}
      />
      <Card className="p-3">
        <div className="flex items-center gap-2 mb-3">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input data-testid="data-table-search-input" placeholder="Search by name or admission no" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 h-9" />
          </div>
          <div className="ml-auto text-xs text-muted-foreground">{data?.total ?? 0} students</div>
        </div>
        <div className="rounded-xl border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Admission</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Gender</TableHead>
                <TableHead>Roll</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.items || []).map((s) => (
                <TableRow data-testid={`data-table-row-${s.id}`} key={s.id} className="hover:bg-accent/40">
                  <TableCell className="font-mono text-xs">{s.admission_no}</TableCell>
                  <TableCell className="font-medium">{s.first_name} {s.last_name}</TableCell>
                  <TableCell className="text-muted-foreground">{s.gender || '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{s.roll_no || '—'}</TableCell>
                  <TableCell><StatusBadge status={s.status || 'active'} /></TableCell>
                  <TableCell className="text-right"><Link to={`/app/students/${s.id}`} className="text-primary text-sm hover:underline" data-testid={`student-open-${s.id}`}>Open</Link></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {(!isLoading && (data?.items?.length ?? 0) === 0) && (
            <div className="p-6"><EmptyState icon={Users} title="No students yet" description="Add a student to get started." /></div>
          )}
        </div>
      </Card>
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onDone={() => qc.invalidateQueries({ queryKey: ['students'] })} />
    </div>
  );
}

function ImportDialog({ open, onClose, onDone }) {
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const onPreview = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const r = await api.post(ApiPaths.importsStudentsPreview, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setPreview(r.data);
    } catch (e) { toast.error(e.response?.data?.detail || 'Preview failed'); }
    setBusy(false);
  };
  const onCommit = async () => {
    if (!preview?.valid?.length) return;
    setBusy(true);
    try {
      const r = await api.post(ApiPaths.importsStudentsCommit, { valid: preview.valid });
      toast.success(`Imported ${r.data.inserted} students`); onDone(); onClose(); setPreview(null); setFile(null);
    } catch (e) { toast.error(e.response?.data?.detail || 'Import failed'); }
    setBusy(false);
  };
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader><DialogTitle>Bulk import students (Excel)</DialogTitle></DialogHeader>
        <div className="text-xs text-muted-foreground">Headers: admission_no, first_name, last_name, gender, dob, roll_no, class_name, section_name, guardian_name, guardian_phone, guardian_email</div>
        <Input data-testid="import-file" type="file" accept=".xlsx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        {preview && (
          <div className="text-sm border rounded-lg p-3">
            <div className="text-emerald-600">Valid rows: {preview.valid_count}</div>
            <div className="text-rose-600">Errors: {preview.error_count}</div>
            {preview.errors?.length > 0 && (
              <ul className="mt-2 text-xs space-y-1 max-h-32 overflow-y-auto">
                {preview.errors.slice(0, 10).map((er, i) => <li key={i}>Row {er.row}: {er.reason}</li>)}
              </ul>
            )}
          </div>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          {!preview ? (
            <Button data-testid="preview-import" onClick={onPreview} disabled={!file || busy}>Preview</Button>
          ) : (
            <Button data-testid="commit-import" onClick={onCommit} disabled={!preview.valid_count || busy}>Import {preview.valid_count}</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
