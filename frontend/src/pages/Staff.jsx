import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { PageHeader, EmptyState, StatusBadge } from '@/components/common/Common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, UserCog } from 'lucide-react';
import { toast } from 'sonner';

export default function Staff() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ employee_id: '', first_name: '', last_name: '', designation: '', department: '', email: '', phone: '' });
  const { data } = useQuery({ queryKey: ['staff'], queryFn: async () => (await api.get(ApiPaths.staff)).data });
  const create = useMutation({
    mutationFn: async (p) => (await api.post(ApiPaths.staff, p)).data,
    onSuccess: () => { toast.success('Staff added'); qc.invalidateQueries({ queryKey: ['staff'] }); setOpen(false); setForm({ employee_id: '', first_name: '', last_name: '', designation: '', department: '', email: '', phone: '' }); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed'),
  });
  return (
    <div className="space-y-5" data-testid="page-staff">
      <PageHeader title="Staff" description="Teachers, accountants, librarians, and more."
        actions={(
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button data-testid="open-create-staff"><Plus className="w-4 h-4 mr-2" /> New staff</Button></DialogTrigger>
            <DialogContent className="sm:max-w-[560px]">
              <DialogHeader><DialogTitle>New staff member</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 gap-3">
                {[['employee_id', 'Employee ID'], ['first_name', 'First name'], ['last_name', 'Last name'], ['designation', 'Designation'], ['department', 'Department'], ['email', 'Email'], ['phone', 'Phone']].map(([k, l]) => (
                  <div key={k} className="col-span-1"><Label>{l}</Label><Input data-testid={`form-input-${k}`} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></div>
                ))}
              </div>
              <DialogFooter><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button data-testid="submit-create-staff" onClick={() => create.mutate(form)} disabled={!form.employee_id || !form.first_name}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )} />
      <Card className="p-3">
        <div className="rounded-xl border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.items || []).map((s) => (
                <TableRow data-testid={`staff-row-${s.id}`} key={s.id}>
                  <TableCell className="font-mono text-xs">{s.employee_id}</TableCell>
                  <TableCell className="font-medium">{s.first_name} {s.last_name}</TableCell>
                  <TableCell>{s.designation}</TableCell>
                  <TableCell>{s.department}</TableCell>
                  <TableCell><StatusBadge status={s.status || 'active'} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {(!data?.items || data.items.length === 0) && <div className="p-6"><EmptyState icon={UserCog} title="No staff yet" description="Add your first team member." /></div>}
        </div>
      </Card>
    </div>
  );
}
