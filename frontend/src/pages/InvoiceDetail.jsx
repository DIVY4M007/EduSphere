import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, ApiPaths } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader, StatusBadge } from '@/components/common/Common';
import { ChevronLeft, CreditCard } from 'lucide-react';
import { toast } from 'sonner';

export default function InvoiceDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data: inv } = useQuery({ queryKey: ['invoice', id], queryFn: async () => (await api.get(`${ApiPaths.invoices}/${id}`)).data });
  const [busy, setBusy] = useState(false);
  const pay = async () => {
    setBusy(true);
    try {
      const r = await api.post(ApiPaths.paymentsCheckout, { invoice_id: id, origin_url: window.location.origin + '/app' });
      window.location.href = r.data.url;
    } catch (e) { toast.error(e.response?.data?.detail || 'Payment failed'); setBusy(false); }
  };
  if (!inv) return null;
  return (
    <div className="space-y-5" data-testid="page-invoice-detail">
      <PageHeader title={`Invoice ${inv.invoice_no}`} description={`${inv.student_name} · ${inv.admission_no}`}
        actions={<Link to="/app/fees"><Button variant="outline"><ChevronLeft className="w-4 h-4 mr-1" /> Back</Button></Link>} />
      <div className="grid grid-cols-12 gap-4">
        <Card className="col-span-12 lg:col-span-8 p-5">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Line items</div>
          <table className="w-full text-sm"><thead><tr className="text-xs text-muted-foreground"><th className="text-left p-1.5">Item</th><th className="text-right p-1.5">Amount</th></tr></thead><tbody>{(inv.items || []).map((i, idx) => (<tr key={idx} className="border-t"><td className="p-2">{i.name}</td><td className="p-2 text-right tabular-nums">${(i.amount || 0).toFixed(2)}</td></tr>))}<tr className="border-t text-muted-foreground"><td className="p-2">Subtotal</td><td className="p-2 text-right tabular-nums">${(inv.sub_total || 0).toFixed(2)}</td></tr><tr className="text-muted-foreground"><td className="p-2">Discount</td><td className="p-2 text-right tabular-nums">-${(inv.discount || 0).toFixed(2)}</td></tr><tr className="border-t font-semibold"><td className="p-2">Total</td><td className="p-2 text-right tabular-nums">${(inv.total || 0).toFixed(2)}</td></tr></tbody></table>
          {inv.payments?.length > 0 && (
            <div className="mt-5"><div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Payments</div>
              <ul className="text-sm divide-y border rounded-lg">{inv.payments.map((p, i) => (<li key={i} className="p-3 flex items-center justify-between"><div><div className="font-medium">{p.method}</div><div className="text-xs text-muted-foreground">{p.receipt_no || p.session_id}</div></div><div className="text-right"><div className="tabular-nums">${(p.amount || 0).toFixed(2)}</div><div className="text-xs text-muted-foreground">{p.paid_at?.slice(0,10)}</div></div></li>))}</ul></div>
          )}
        </Card>
        <Card className="col-span-12 lg:col-span-4 p-5">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Amount due</div>
          <div data-testid="invoice-amount" className="font-display text-3xl font-semibold tabular-nums mt-1">${(inv.balance || 0).toFixed(2)}</div>
          <div className="mt-2"><StatusBadge status={inv.status} /></div>
          {inv.balance > 0 && (
            <Button data-testid="invoice-pay-now-button" onClick={pay} disabled={busy} className="w-full mt-5 h-11"><CreditCard className="w-4 h-4 mr-2" /> {busy ? 'Redirecting…' : 'Pay with Stripe'}</Button>
          )}
        </Card>
      </div>
    </div>
  );
}
