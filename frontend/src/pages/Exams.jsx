import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { PageHeader, EmptyState } from '@/components/common/Common';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Plus, FileSpreadsheet, Save } from 'lucide-react';
import { toast } from 'sonner';

export default function Exams() {
  const qc = useQueryClient();
  const { data: exams } = useQuery({ queryKey: ['exams'], queryFn: async () => (await api.get(ApiPaths.exams)).data });
  const { data: years } = useQuery({ queryKey: ['years'], queryFn: async () => (await api.get(ApiPaths.academicYears)).data });
  const { data: classes } = useQuery({ queryKey: ['classes-all'], queryFn: async () => (await api.get(ApiPaths.classes)).data });
  const { data: subjects } = useQuery({ queryKey: ['subjects'], queryFn: async () => (await api.get(ApiPaths.subjects)).data });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ academic_year_id: '', name: '', type: 'midterm' });
  const create = useMutation({ mutationFn: async (p) => (await api.post(ApiPaths.exams, p)).data, onSuccess: () => { qc.invalidateQueries({ queryKey: ['exams'] }); setOpen(false); toast.success('Exam created'); } });
  const [activeExam, setActiveExam] = useState(null);
  return (
    <div className="space-y-5" data-testid="page-exams">
      <PageHeader title="Examinations" description="Create exams, set subjects, enter marks."
        actions={(
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button data-testid="open-create-exam"><Plus className="w-4 h-4 mr-2" /> New exam</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New exam</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div><Label>Academic year</Label>
                  <select data-testid="exam-year" className="h-10 w-full px-3 rounded-md border bg-background" value={form.academic_year_id} onChange={(e) => setForm({ ...form, academic_year_id: e.target.value })}>
                    <option value="">Select…</option>
                    {(years || []).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
                  </select></div>
                <div><Label>Name</Label><Input data-testid="exam-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Mid-Term" /></div>
                <div><Label>Type</Label>
                  <select data-testid="exam-type" className="h-10 w-full px-3 rounded-md border bg-background" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    {['midterm', 'final', 'quiz', 'unit-test', 'practical'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select></div>
              </div>
              <DialogFooter><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button data-testid="submit-create-exam" onClick={() => create.mutate(form)} disabled={!form.academic_year_id || !form.name}>Save</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        )} />
      <div className="grid grid-cols-12 gap-4">
        <Card className="col-span-12 lg:col-span-4 p-3">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2 px-2">Exams</div>
          <div className="divide-y">
            {(exams || []).map((e) => (
              <button key={e.id} data-testid={`exam-row-${e.id}`} onClick={() => setActiveExam(e)} className={`w-full text-left p-3 rounded-md hover:bg-accent/40 ${activeExam?.id === e.id ? 'bg-accent/60' : ''}`}>
                <div className="font-medium text-sm">{e.name}</div>
                <div className="text-xs text-muted-foreground">{e.type} · {e.status}</div>
              </button>
            ))}
            {(!exams || !exams.length) && <div className="p-6"><EmptyState icon={FileSpreadsheet} title="No exams yet" description="Create your first exam." /></div>}
          </div>
        </Card>
        <Card className="col-span-12 lg:col-span-8 p-5">
          {!activeExam ? <div className="text-sm text-muted-foreground">Select an exam to manage subjects and marks.</div> : (
            <ExamSubjectsAndMarks exam={activeExam} classes={classes} subjects={subjects} />
          )}
        </Card>
      </div>
    </div>
  );
}

function ExamSubjectsAndMarks({ exam, classes, subjects }) {
  const qc = useQueryClient();
  const [classId, setClassId] = useState('');
  const { data: examSubs, refetch } = useQuery({ enabled: !!exam, queryKey: ['examSubs', exam.id, classId], queryFn: async () => (await api.get(ApiPaths.examSubjects, { params: { exam_id: exam.id, class_id: classId || undefined } })).data });
  const [esForm, setEsForm] = useState({ subject_id: '', max_marks: 100, passing_marks: 35 });
  const createES = useMutation({
    mutationFn: async () => (await api.post(ApiPaths.examSubjects, { exam_id: exam.id, class_id: classId, subject_id: esForm.subject_id, max_marks: parseFloat(esForm.max_marks), passing_marks: parseFloat(esForm.passing_marks) })).data,
    onSuccess: () => { refetch(); setEsForm({ subject_id: '', max_marks: 100, passing_marks: 35 }); toast.success('Subject added'); }
  });
  const { data: students } = useQuery({ enabled: !!classId, queryKey: ['students-class', classId], queryFn: async () => (await api.get(ApiPaths.students, { params: { class_id: classId, limit: 500 } })).data });
  const { data: existingMarks } = useQuery({ enabled: !!exam && !!classId, queryKey: ['marks', exam.id, classId], queryFn: async () => (await api.get(ApiPaths.marks, { params: { exam_id: exam.id } })).data });
  const [marks, setMarks] = useState({});
  React.useEffect(() => {
    const m = {};
    (existingMarks || []).forEach((mk) => { m[`${mk.student_id}:${mk.exam_subject_id}`] = mk.marks_obtained; });
    setMarks(m);
  }, [existingMarks]);
  const saveMarks = async () => {
    const entries = [];
    (students?.items || []).forEach((stu) => {
      (examSubs || []).forEach((es) => {
        const k = `${stu.id}:${es.id}`;
        if (marks[k] !== undefined && marks[k] !== '') entries.push({ student_id: stu.id, exam_subject_id: es.id, marks_obtained: parseFloat(marks[k]) || 0 });
      });
    });
    if (!entries.length) return toast.info('Nothing to save');
    try { const r = await api.post(ApiPaths.marks, { entries }); toast.success(`Saved ${r.data.saved} marks`); } catch (e) { toast.error('Save failed'); }
  };
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div><Label>Class</Label>
          <select data-testid="exam-class" className="h-10 px-3 rounded-md border bg-background" value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Select…</option>
            {(classes || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
      </div>
      {classId && (
        <>
          <div className="mt-4 border rounded-lg p-3">
            <div className="text-sm font-medium mb-2">Subjects for this exam × class</div>
            <div className="flex flex-wrap items-end gap-2 mb-3">
              <select data-testid="es-subject" className="h-9 px-3 rounded-md border bg-background" value={esForm.subject_id} onChange={(e) => setEsForm({ ...esForm, subject_id: e.target.value })}>
                <option value="">Pick subject…</option>
                {(subjects || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <Input data-testid="es-max" className="w-24" type="number" value={esForm.max_marks} onChange={(e) => setEsForm({ ...esForm, max_marks: e.target.value })} />
              <Input data-testid="es-pass" className="w-24" type="number" value={esForm.passing_marks} onChange={(e) => setEsForm({ ...esForm, passing_marks: e.target.value })} />
              <Button data-testid="es-add" onClick={() => createES.mutate()} disabled={!esForm.subject_id}><Plus className="w-4 h-4 mr-2" /> Add</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(examSubs || []).map((es) => {
                const subj = (subjects || []).find((s) => s.id === es.subject_id);
                return <span key={es.id} className="text-[11px] px-2 py-1 rounded-full border">{subj?.name} · {es.max_marks}</span>;
              })}
            </div>
          </div>
          {(examSubs?.length ?? 0) > 0 && (students?.items?.length ?? 0) > 0 && (
            <div className="mt-4 border rounded-lg overflow-auto">
              <table className="w-full text-sm" data-testid="marks-entry-matrix">
                <thead className="sticky top-0 bg-card border-b"><tr className="text-xs uppercase tracking-wider text-muted-foreground"><th className="text-left p-2 sticky left-0 bg-card">Student</th>{examSubs.map((es) => { const subj = (subjects || []).find((s) => s.id === es.subject_id); return <th key={es.id} className="text-center p-2">{subj?.name}<div className="text-[10px] text-muted-foreground">/{es.max_marks}</div></th>; })}</tr></thead>
                <tbody>
                  {(students?.items || []).map((stu) => (
                    <tr key={stu.id} className="border-t hover:bg-accent/30">
                      <td className="p-2 sticky left-0 bg-card"><div className="font-medium">{stu.first_name} {stu.last_name}</div><div className="text-[11px] font-mono text-muted-foreground">{stu.admission_no}</div></td>
                      {examSubs.map((es) => { const k = `${stu.id}:${es.id}`; return <td key={es.id} className="p-2 text-center"><Input data-testid={`marks-cell-${stu.id}-${es.id}`} className="h-9 w-20 text-center tabular-nums mx-auto" type="number" value={marks[k] ?? ''} onChange={(e) => setMarks({ ...marks, [k]: e.target.value })} /></td>; })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="p-3 border-t flex justify-end"><Button data-testid="marks-save" onClick={saveMarks}><Save className="w-4 h-4 mr-2" /> Save marks</Button></div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
