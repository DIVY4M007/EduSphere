import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { PageHeader } from '@/components/common/Common';
import { Save, Palette } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/auth';

export default function Settings() {
  return (
    <div className="space-y-5" data-testid="page-settings">
      <PageHeader title="Settings" description="Branding, users, and account preferences." />
      <Tabs defaultValue="branding">
        <TabsList>
          <TabsTrigger value="branding" data-testid="tab-branding">Branding</TabsTrigger>
          <TabsTrigger value="users" data-testid="tab-users">Users</TabsTrigger>
        </TabsList>
        <TabsContent value="branding"><Branding /></TabsContent>
        <TabsContent value="users"><Users /></TabsContent>
      </Tabs>
    </div>
  );
}

function Branding() {
  const qc = useQueryClient();
  const refreshMe = useAuthStore((s) => s.refreshMe);
  const { data } = useQuery({ queryKey: ['tenant-settings'], queryFn: async () => (await api.get(ApiPaths.settingsTenant)).data });
  const [f, setF] = useState({ name: '', logo_url: '', address: '', phone: '', email: '', website: '', theme: { primary: '#6366f1' } });
  useEffect(() => { if (data) setF({ name: data.name || '', logo_url: data.logo_url || '', address: data.address || '', phone: data.phone || '', email: data.email || '', website: data.website || '', theme: data.theme || { primary: '#6366f1' } }); }, [data]);
  const save = useMutation({
    mutationFn: async () => (await api.put(ApiPaths.settingsTenant, f)).data,
    onSuccess: async () => { toast.success('Saved'); qc.invalidateQueries({ queryKey: ['tenant-settings'] }); await refreshMe(); },
    onError: (e) => toast.error(e.response?.data?.detail || 'Failed'),
  });
  return (
    <Card className="p-5 mt-3 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div><Label>School name</Label><Input data-testid="set-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><Label>Logo URL</Label><Input data-testid="set-logo" value={f.logo_url} onChange={(e) => setF({ ...f, logo_url: e.target.value })} /></div>
        <div><Label>Address</Label><Input data-testid="set-address" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></div>
        <div><Label>Phone</Label><Input data-testid="set-phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        <div><Label>Email</Label><Input data-testid="set-email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div><Label>Website</Label><Input data-testid="set-website" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></div>
        <div><Label className="flex items-center gap-1"><Palette className="w-3.5 h-3.5" /> Primary color (hex)</Label><Input data-testid="set-primary" value={f.theme?.primary || ''} onChange={(e) => setF({ ...f, theme: { ...(f.theme || {}), primary: e.target.value } })} placeholder="#0ea5e9" /></div>
      </div>
      <div><Button data-testid="save-branding" onClick={() => save.mutate()}><Save className="w-4 h-4 mr-2" /> Save</Button></div>
    </Card>
  );
}

function Users() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['users'], queryFn: async () => (await api.get(ApiPaths.users)).data });
  const [f, setF] = useState({ email: '', password: 'Password@123', first_name: '', last_name: '', roles: ['TEACHER'] });
  const create = useMutation({ mutationFn: async () => (await api.post(ApiPaths.users, f)).data, onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); toast.success('User created'); setF({ email: '', password: 'Password@123', first_name: '', last_name: '', roles: ['TEACHER'] }); } });
  const roles = ['SCHOOL_OWNER','PRINCIPAL','VICE_PRINCIPAL','ADMIN','ACCOUNTANT','TEACHER','CLASS_TEACHER','EXAM_CONTROLLER','RECEPTIONIST','HR','PAYROLL_OFFICER','PARENT','STUDENT'];
  return (
    <Card className="p-5 mt-3 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
        <div className="md:col-span-2"><Label>Email</Label><Input data-testid="user-email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div><Label>First</Label><Input data-testid="user-fn" value={f.first_name} onChange={(e) => setF({ ...f, first_name: e.target.value })} /></div>
        <div><Label>Last</Label><Input data-testid="user-ln" value={f.last_name} onChange={(e) => setF({ ...f, last_name: e.target.value })} /></div>
        <div><Label>Role</Label>
          <select data-testid="user-role" className="h-10 w-full px-3 rounded-md border bg-background" value={f.roles[0]} onChange={(e) => setF({ ...f, roles: [e.target.value] })}>
            {roles.map((r) => <option key={r} value={r}>{r}</option>)}
          </select></div>
        <Button data-testid="create-user" onClick={() => create.mutate()} disabled={!f.email || !f.first_name}>Create</Button>
      </div>
      <div className="rounded-xl border overflow-hidden">
        <table className="w-full text-sm"><thead className="bg-card border-b"><tr className="text-xs uppercase tracking-wider text-muted-foreground"><th className="text-left p-3">Email</th><th className="text-left p-3">Name</th><th className="text-left p-3">Roles</th><th className="text-left p-3">Status</th></tr></thead><tbody>{(data?.items || []).map((u) => (<tr key={u.id} className="border-t" data-testid={`user-row-${u.id}`}><td className="p-3">{u.email}</td><td className="p-3">{u.first_name} {u.last_name}</td><td className="p-3 text-xs">{(u.roles || []).join(', ')}</td><td className="p-3">{u.status}</td></tr>))}</tbody></table>
      </div>
    </Card>
  );
}
