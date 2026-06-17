import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { PageHeader, EmptyState } from '@/components/common/Common';
import { Megaphone, Plus, Pin } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore, hasRole, ROLE } from '@/store/auth';

export default function Announcements() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canPost = hasRole(user, ROLE.SUPER_ADMIN, ROLE.PRINCIPAL, ROLE.VICE_PRINCIPAL, ROLE.ADMIN, ROLE.TEACHER, ROLE.CLASS_TEACHER, ROLE.EXAM_CONTROLLER);
  const { data } = useQuery({ queryKey: ['announcements'], queryFn: async () => (await api.get(ApiPaths.announcements)).data });
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: '', body: '', audience_roles: [], pinned: false });
  const create = useMutation({ mutationFn: async () => (await api.post(ApiPaths.announcements, f)).data, onSuccess: () => { qc.invalidateQueries({ queryKey: ['announcements'] }); setOpen(false); setF({ title: '', body: '', audience_roles: [], pinned: false }); toast.success('Posted'); } });
  return (
    <div className="space-y-5" data-testid="page-announcements">
      <PageHeader title="Announcements" description="Notice board for your school."
        actions={canPost && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button data-testid="open-create-announcement"><Plus className="w-4 h-4 mr-2" /> New post</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New announcement</DialogTitle></DialogHeader>
              <div className="space-y-3"><div><Label>Title</Label><Input data-testid="ann-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div><div><Label>Message</Label><Textarea data-testid="ann-body" rows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></div><div className="flex items-center gap-2"><input data-testid="ann-pin" id="pin" type="checkbox" checked={f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} /><Label htmlFor="pin" className="cursor-pointer">Pin to top</Label></div></div>
              <DialogFooter><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button data-testid="submit-announcement" onClick={() => create.mutate()} disabled={!f.title || !f.body}>Post</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )} />
      <div className="space-y-3">
        {(data || []).map((a) => (
          <Card key={a.id} className="p-5" data-testid={`announcement-${a.id}`}>
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-accent/60 grid place-items-center shrink-0">{a.pinned ? <Pin className="w-4 h-4" /> : <Megaphone className="w-4 h-4" />}</div>
              <div className="flex-1">
                <div className="font-display font-semibold">{a.title}</div>
                <div className="text-sm text-muted-foreground whitespace-pre-wrap mt-1">{a.body}</div>
                <div className="text-xs text-muted-foreground mt-2">{a.author_name || ''} · {a.created_at?.slice(0,10)}</div>
              </div>
            </div>
          </Card>
        ))}
        {(!data || !data.length) && <EmptyState icon={Megaphone} title="No announcements" description="When the principal or teachers post, it shows up here." />}
      </div>
    </div>
  );
}
