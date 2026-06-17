import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { PageHeader, EmptyState } from '@/components/common/Common';
import { Building2, Plus, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/auth';

export default function Tenants() {
  const qc = useQueryClient();
  const { setTenantOverride } = useAuthStore.getState();
  const refreshMe = useAuthStore((s) => s.refreshMe);
  const { data } = useQuery({ queryKey: ['tenants'], queryFn: async () => (await api.get(ApiPaths.tenants)).data });
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ code: '', name: '', address: '', phone: '', email: '', website: '' });
  const [popen, setPOpen] = useState(false);
  const [pForm, setPForm] = useState({ tenant_id: '', email: '', password: 'Password@123', first_name: '', last_name: '' });
  const create = useMutation({ mutationFn: async () => (await api.post(ApiPaths.tenants, f)).data, onSuccess: () => { qc.invalidateQueries({ queryKey: ['tenants'] }); setOpen(false); toast.success('School onboarded'); setF({ code: '', name: '', address: '', phone: '', email: '', website: '' }); }, onError: (e) => toast.error(e.response?.data?.detail || 'Failed') });
  const createP = useMutation({ mutationFn: async () => (await api.post(`${ApiPaths.tenants}/${pForm.tenant_id}/principal`, { email: pForm.email, password: pForm.password, first_name: pForm.first_name, last_name: pForm.last_name })).data, onSuccess: () => { toast.success('Principal created'); setPOpen(false); } });
  return (
    <div className="space-y-5" data-testid="page-tenants">
      <PageHeader title="Tenants (Schools)" description="Onboard new schools and impersonate any tenant."
        actions={(
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button data-testid="open-create-tenant"><Plus className="w-4 h-4 mr-2" /> Onboard school</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Onboard new school</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 gap-3">
                {[['code', 'Code (unique)'], ['name', 'Name'], ['address', 'Address'], ['phone', 'Phone'], ['email', 'Email'], ['website', 'Website']].map(([k, l]) => (
                  <div key={k} className="col-span-1"><Label>{l}</Label><Input data-testid={`tenant-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
                ))}
              </div>
              <DialogFooter><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button data-testid="submit-tenant" onClick={() => create.mutate()} disabled={!f.code || !f.name}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )} />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {(data || []).map((t) => (
          <Card key={t.id} className="p-4" data-testid={`tenant-card-${t.id}`}>
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-accent grid place-items-center"><Building2 className="w-5 h-5" /></div>
              <div className="flex-1"><div className="font-display font-semibold">{t.name}</div><div className="text-xs text-muted-foreground font-mono">{t.code}</div></div>
            </div>
            <div className="mt-3 text-xs text-muted-foreground space-y-0.5">
              <div>{t.address}</div><div>{t.email} {t.phone && `· ${t.phone}`}</div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button data-testid={`tenant-impersonate-${t.id}`} size="sm" variant="outline" onClick={async () => { setTenantOverride(t.id); await refreshMe(); toast.success(`Switched to ${t.name}`); }}>Impersonate <ArrowRight className="w-3 h-3 ml-1" /></Button>
              <Button data-testid={`tenant-add-principal-${t.id}`} size="sm" variant="ghost" onClick={() => { setPForm({ ...pForm, tenant_id: t.id }); setPOpen(true); }}>Add principal</Button>
            </div>
          </Card>
        ))}
      </div>
      {(!data || !data.length) && <EmptyState icon={Building2} title="No schools yet" description="Onboard your first school to get started." />}
      <Dialog open={popen} onOpenChange={setPOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create principal for school</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            {[['email', 'Email'], ['password', 'Password'], ['first_name', 'First name'], ['last_name', 'Last name']].map(([k, l]) => (
              <div key={k} className="col-span-1"><Label>{l}</Label><Input data-testid={`p-${k}`} value={pForm[k]} onChange={(e) => setPForm({ ...pForm, [k]: e.target.value })} /></div>
            ))}
          </div>
          <DialogFooter><Button variant="ghost" onClick={() => setPOpen(false)}>Cancel</Button><Button data-testid="submit-principal" onClick={() => createP.mutate()}>Create</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
