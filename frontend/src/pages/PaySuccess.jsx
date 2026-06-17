import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api, ApiPaths } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export default function PaySuccess() {
  const [params] = useSearchParams();
  const sid = params.get('session_id');
  const [state, setState] = useState({ status: 'checking', payment_status: null });
  useEffect(() => {
    if (!sid) { setState({ status: 'error', payment_status: 'no_session' }); return; }
    let cancelled = false; let attempts = 0;
    const poll = async () => {
      try {
        const r = await api.get(ApiPaths.paymentsStatus(sid));
        if (cancelled) return;
        setState(r.data);
        if (r.data.payment_status === 'paid' || r.data.status === 'expired') return;
        attempts += 1; if (attempts < 6) setTimeout(poll, 2000);
      } catch (_) { if (!cancelled) setState({ status: 'error', payment_status: 'failed' }); }
    };
    poll();
    return () => { cancelled = true; };
  }, [sid]);
  const paid = state.payment_status === 'paid';
  return (
    <div className="max-w-xl mx-auto py-10" data-testid="page-pay-success">
      <Card className="p-8 text-center">
        {paid ? <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500" /> : state.status === 'checking' ? <Loader2 className="w-12 h-12 mx-auto animate-spin text-muted-foreground" /> : <AlertCircle className="w-12 h-12 mx-auto text-rose-500" />}
        <h2 className="font-display text-2xl font-semibold mt-3">{paid ? 'Payment successful' : state.status === 'checking' ? 'Confirming payment…' : 'Payment not completed'}</h2>
        <p className="text-sm text-muted-foreground mt-1">{paid ? 'Your receipt has been generated.' : 'You can try again or contact accounts.'}</p>
        <Link to="/app/fees"><Button className="mt-6">Back to fees</Button></Link>
      </Card>
    </div>
  );
}
