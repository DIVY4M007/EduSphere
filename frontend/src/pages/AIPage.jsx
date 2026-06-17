import React, { useEffect, useRef, useState } from 'react';
import { api, ApiPaths } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/common/Common';
import { Bot, Send, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export default function AIPage() {
  const [msgs, setMsgs] = useState([{ role: 'assistant', text: 'Hi! I am EduSphere AI. Ask me about your school — attendance trends, fee outstanding, or anything else.' }]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sid, setSid] = useState(null);
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);
  const send = async () => {
    if (!text.trim()) return;
    const user_text = text.trim();
    setMsgs((m) => [...m, { role: 'user', text: user_text }]);
    setText(''); setBusy(true);
    try {
      const r = await api.post(ApiPaths.aiChat, { message: user_text, session_id: sid });
      setSid(r.data.session_id);
      setMsgs((m) => [...m, { role: 'assistant', text: r.data.reply }]);
    } catch (e) { toast.error(e.response?.data?.detail || 'AI error'); }
    setBusy(false);
  };
  return (
    <div className="space-y-5" data-testid="page-ai">
      <PageHeader title="AI Assistant" description="Tenant-scoped assistant for queries, drafting, and insights." />
      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b flex items-center gap-2"><div className="h-8 w-8 rounded-lg bg-primary text-primary-foreground grid place-items-center"><Bot className="w-4 h-4" /></div><div><div className="font-display font-semibold text-sm">EduSphere AI</div><div className="text-xs text-muted-foreground flex items-center gap-1"><Sparkles className="w-3 h-3" /> Powered by Emergent LLM</div></div></div>
        <div className="p-4 h-[460px] overflow-y-auto space-y-3">
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`} data-testid={`ai-msg-${i}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-accent/60'}`}>{m.text}</div>
            </div>
          ))}
          {busy && <div className="text-xs text-muted-foreground">EduSphere AI is thinking…</div>}
          <div ref={endRef} />
        </div>
        <div className="p-3 border-t flex gap-2">
          <Input data-testid="ai-input" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Ask anything…" />
          <Button data-testid="ai-send" onClick={send} disabled={busy || !text.trim()}><Send className="w-4 h-4" /></Button>
        </div>
      </Card>
    </div>
  );
}
