import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { PageHeader, EmptyState, StatusBadge } from '@/components/common/Common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Plus, Wallet, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore, hasRole, ROLE } from '@/store/auth';

export default function Fees() {
  const user = useAuthStore((s) => s.user);
  const canManage = hasRole(user, ROLE.SUPER_ADMIN, ROLE.PRINCIPAL, ROLE.VICE_PRINCIPAL, ROLE.ADMIN, ROLE.ACCOUNTANT);
  return (
    <div className="space-y-5" data-testid="page-fees">
      <PageHeader title="Fees" description="Categories, invoices, and online payments." />
      <Tabs defaultValue="invoices">
        <TabsList>
          <TabsTrigger value="invoices" data-testid="tab-invoices">Invoices</TabsTrigger>
          {canManage && <TabsTrigger value="categories" data-testid="tab-categories">Categories</TabsTrigger>}
          {canManage && <TabsTrigger value="outstanding" data-testid="tab-outstanding">Outstanding</TabsTrigger>}
        </TabsList>
        <TabsContent value="invoices"><InvoicesTab canManage={canManage} /></TabsContent>
        {canManage && <TabsContent value="categories"><CategoriesTab /></TabsContent>}
        {canManage && <TabsContent value="outstanding"><OutstandingTab /></TabsContent>}
      </Tabs>
    </div>
  );
}

function InvoicesTab({ canManage }) {
  const qc = useQueryClient();
  const nav = useNavigate();
  const { data } = useQuery({ queryKey: ['invoices'], queryFn: async () => (await api.get(ApiPaths.invoices)).data });
  const { data: students } = useQuery({ queryKey: ['students-all'], queryFn: async () => (await api.get(ApiPaths.students, { params: { limit: 500 } })).data });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ student_id: '', items: [{ name: 'Tuition', amount: 200 }], discount: 0, due_date: '' });
  const create = useMutation({
    mutationFn: async () => (await api.post(ApiPaths.invoices, form)).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoices'] }); setOpen(false); toast.success('Invoice created'); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed'),
  });
  return (
    <Card className="p-3 mt-3">
      {canManage && (
        <div className="flex justify-end mb-3">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button data-testid="open-create-invoice"><Plus className="w-4 h-4 mr-2" /> New invoice</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New invoice</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Student</Label>
                  <select data-testid="inv-student" className="h-10 w-full px-3 rounded-md border bg-background" value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
                    <option value="">Select student…</option>
                    {(students?.items || []).map((s) => <option key={s.id} value={s.id}>{s.admission_no} — {s.first_name} {s.last_name}</option>)}
                  </select></div>
                {form.items.map((it, i) => (
                  <div key={i} className="grid grid-cols-5 gap-2">
                    <Input data-testid={`inv-item-name-${i}`} className="col-span-3" value={it.name} onChange={(e) => { const arr = [...form.items]; arr[i] = { ...arr[i], name: e.target.value }; setForm({ ...form, items: arr }); }} placeholder="Item name" />
                    <Input data-testid={`inv-item-amount-${i}`} className="col-span-2" type="number" value={it.amount} onChange={(e) => { const arr = [...form.items]; arr[i] = { ...arr[i], amount: parseFloat(e.target.value) || 0 }; setForm({ ...form, items: arr }); }} />
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => setForm({ ...form, items: [...form.items, { name: '', amount: 0 }] })}><Plus className="w-3 h-3 mr-1" /> Add line</Button>
                <div className="grid grid-cols-2 gap-2"><div><Label>Discount</Label><Input data-testid="inv-discount" type="number" value={form.discount} onChange={(e) => setForm({ ...form, discount: parseFloat(e.target.value) || 0 })} /></div><div><Label>Due date</Label><Input data-testid="inv-due" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div></div>
              </div>
              <DialogFooter><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button data-testid="submit-create-invoice" onClick={() => create.mutate()} disabled={!form.student_id || create.isPending}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}
      <div className="rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-card border-b"><tr className="text-xs uppercase tracking-wider text-muted-foreground"><th className="text-left p-3">Invoice</th><th className="text-left p-3">Student</th><th className="text-right p-3">Total</th><th className="text-right p-3">Balance</th><th className="p-3">Status</th><th></th></tr></thead>
          <tbody>
            {(data?.items || []).map((i) => (
              <tr key={i.id} className="border-t hover:bg-accent/30" data-testid={`invoice-row-${i.id}`}>
                <td className="p-3 font-mono text-xs">{i.invoice_no}</td>
                <td className="p-3">{i.student_name} <span className="text-xs text-muted-foreground font-mono">{i.admission_no}</span></td>
                <td className="p-3 text-right tabular-nums">${(i.total || 0).toFixed(2)}</td>
                <td className="p-3 text-right tabular-nums">${(i.balance || 0).toFixed(2)}</td>
                <td className="p-3"><StatusBadge status={i.status} /></td>
                <td className="p-3 text-right"><Button data-testid={`invoice-open-${i.id}`} variant="ghost" size="sm" onClick={() => nav(`/app/fees/invoices/${i.id}`)}>Open <ArrowRight className="w-3 h-3 ml-1" /></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!data?.items || !data.items.length) && <div className="p-6"><EmptyState icon={Wallet} title="No invoices yet" description="Create the first invoice." /></div>}
      </div>
    </Card>
  );
}

function CategoriesTab() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['fee-cats'], queryFn: async () => (await api.get(ApiPaths.feeCategories)).data });
  const [f, setF] = useState({ name: '', amount: 0, frequency: 'monthly' });
  const create = useMutation({ mutationFn: async () => (await api.post(ApiPaths.feeCategories, f)).data, onSuccess: () => { qc.invalidateQueries({ queryKey: ['fee-cats'] }); setF({ name: '', amount: 0, frequency: 'monthly' }); toast.success('Saved'); } });
  return (
    <Card className="p-5 mt-3">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <div><Label>Name</Label><Input data-testid="feecat-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><Label>Amount</Label><Input data-testid="feecat-amount" type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: parseFloat(e.target.value) || 0 })} /></div>
        <div><Label>Frequency</Label>
          <select data-testid="feecat-freq" className="h-10 px-3 rounded-md border bg-background w-full" value={f.frequency} onChange={(e) => setF({ ...f, frequency: e.target.value })}>
            {['monthly', 'quarterly', 'annual', 'one-time'].map((x) => <option key={x} value={x}>{x}</option>)}
          </select></div>
        <Button data-testid="feecat-create" onClick={() => create.mutate()} disabled={!f.name}><Plus className="w-4 h-4 mr-2" /> Add</Button>
      </div>
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-2">
        {(data || []).map((c) => <div key={c.id} className="p-3 rounded-lg border text-sm"><div className="font-medium">{c.name}</div><div className="text-xs text-muted-foreground">{c.frequency} · ${c.amount}</div></div>)}
      </div>
      {(!data || !data.length) && <EmptyState icon={Wallet} title="No categories" description="Add categories like Tuition, Transport, Library." />}
    </Card>
  );
}

function OutstandingTab() {
  const { data } = useQuery({ queryKey: ['outstanding'], queryFn: async () => (await api.get(ApiPaths.outstanding)).data });
  return (
    <Card className="p-5 mt-3">
      <div className="flex items-end justify-between mb-3"><div><div className="text-xs uppercase tracking-wider text-muted-foreground">Total outstanding</div><div className="font-display text-3xl font-semibold tabular-nums">${(data?.total || 0).toFixed(2)}</div></div><div className="text-sm text-muted-foreground">{data?.count || 0} invoices</div></div>
      <div className="rounded-xl border overflow-hidden">
        <table className="w-full text-sm"><thead className="bg-card border-b"><tr className="text-xs uppercase tracking-wider text-muted-foreground"><th className="text-left p-3">Invoice</th><th className="text-left p-3">Student</th><th className="text-right p-3">Balance</th><th className="text-right p-3">Due</th></tr></thead><tbody>{(data?.items || []).map((i) => (<tr key={i.id} className="border-t"><td className="p-3 font-mono text-xs">{i.invoice_no}</td><td className="p-3">{i.student_name}</td><td className="p-3 text-right tabular-nums">${(i.balance || 0).toFixed(2)}</td><td className="p-3 text-right text-xs text-muted-foreground">{i.due_date || '—'}</td></tr>))}</tbody></table>
      </div>
    </Card>
  );
}
