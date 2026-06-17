import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap, Eye, EyeOff, Sparkles, Lock, Mail, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/auth';
import { toast } from 'sonner';

const PRESETS = [
  { label: 'Super Admin', email: 'super@edusphere.test' },
  { label: 'Principal (GFI)', email: 'principal@gfi.test' },
  { label: 'Teacher (GFI)', email: 'teacher@gfi.test' },
  { label: 'Accountant (GFI)', email: 'accountant@gfi.test' },
  { label: 'Parent (GFI)', email: 'parent@gfi.test' },
  { label: 'Student (GFI)', email: 'student@gfi.test' },
  { label: 'Principal (RPS)', email: 'principal@rps.test' },
];

export default function Login() {
  const user = useAuthStore((s) => s.user);
  const login = useAuthStore((s) => s.login);
  const loading = useAuthStore((s) => s.loading);
  const [email, setEmail] = useState('principal@gfi.test');
  const [password, setPassword] = useState('Password@123');
  const [show, setShow] = useState(false);
  const nav = useNavigate();
  if (user) return <Navigate to="/app/dashboard" replace />;
  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      toast.success('Welcome back');
      nav('/app/dashboard');
    } catch (err) { toast.error(err.message); }
  };
  return (
    <div className="min-h-screen bg-background flex">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0" style={{ background: 'radial-gradient(900px circle at 10% 10%, hsla(188,72%,38%,0.20), transparent 55%), radial-gradient(700px circle at 90% 20%, hsla(205,55%,45%,0.15), transparent 60%)' }} />
        <div className="absolute inset-0 noise-bg" />
        <img alt="" src="https://images.unsplash.com/photo-1763098844157-d0fffcc966a1?crop=entropy&cs=srgb&fm=jpg&w=1600&q=80" className="absolute inset-0 w-full h-full object-cover opacity-20" />
        <div className="relative z-10 p-12 flex flex-col justify-between text-foreground w-full">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground grid place-items-center"><GraduationCap className="w-5 h-5" /></div>
            <span className="font-display font-semibold text-lg">EduSphere ERP</span>
          </div>
          <div>
            <h1 className="font-display text-4xl xl:text-5xl font-semibold tracking-tight leading-tight">One operating system<br/>for your school.</h1>
            <p className="mt-3 text-muted-foreground text-base max-w-md">From admissions and attendance to exams, fees, and AI-driven insights — built for thousands of schools.</p>
            <div className="mt-8 flex flex-wrap gap-2">
              {['Multi-tenant', 'RBAC', 'AI Insights', 'Stripe Payments', 'Bulk Excel Import'].map((b) => (
                <span key={b} className="text-xs px-3 py-1 rounded-full border border-border bg-card/60 backdrop-blur">{b}</span>
              ))}
            </div>
          </div>
          <div className="text-xs text-muted-foreground">v1.0 · Production-grade SaaS</div>
        </div>
      </div>
      <div className="w-full lg:w-1/2 flex items-center justify-center px-4 sm:px-8 py-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="w-full max-w-md">
          <Card className="rounded-2xl border bg-card/95 p-7">
            <div className="flex items-center gap-2 mb-1 lg:hidden">
              <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground grid place-items-center"><GraduationCap className="w-4 h-4" /></div>
              <span className="font-display font-semibold">EduSphere ERP</span>
            </div>
            <h2 className="font-display text-2xl font-semibold">Sign in</h2>
            <p className="text-sm text-muted-foreground mt-1">Use a seeded account or your school credentials.</p>
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" data-testid="login-email-input" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9" autoComplete="email" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input id="password" data-testid="login-password-input" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9 pr-10" autoComplete="current-password" required />
                  <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 grid place-items-center rounded hover:bg-accent/60" aria-label="toggle password">
                    {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <Button data-testid="login-submit-button" type="submit" disabled={loading} className="w-full h-10">
                {loading ? 'Signing in...' : (<>Sign in <ChevronRight className="w-4 h-4 ml-1" /></>)}
              </Button>
            </form>
            <div className="mt-6">
              <div className="text-xs text-muted-foreground mb-2 flex items-center gap-1"><Sparkles className="w-3 h-3" /> Demo accounts (password: Password@123)</div>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button type="button" key={p.email} data-testid={`login-preset-${p.email}`} onClick={() => { setEmail(p.email); setPassword('Password@123'); }} className="text-[11px] px-2 py-1 rounded-md border border-border bg-card hover:bg-accent/60">
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
