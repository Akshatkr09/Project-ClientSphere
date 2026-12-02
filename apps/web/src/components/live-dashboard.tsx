'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowRight, Building2, CircleDollarSign, Contact, Target, Users } from 'lucide-react';
import { StatCard } from '@/components/stat-card';
type Summary = { leads: number; contacts: number; companies: number; openOpportunities: number; openPipelineValue: number | string; wonValue: number | string };
const money = (value: number | string) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(value) || 0);
export function LiveDashboard() {
  const [data, setData] = useState<Summary | null>(null); const [error, setError] = useState('');
  useEffect(() => { let active = true; fetch('/api/crm/dashboard/summary', { cache: 'no-store' }).then(async r => { const p = await r.json(); if (!r.ok) throw new Error(p.error?.message ?? 'Could not load dashboard metrics.'); return p.data as Summary; }).then(v => { if (active) setData(v); }).catch(e => { if (active) setError(e instanceof Error ? e.message : 'Could not load dashboard.'); }); return () => { active = false; }; }, []);
  const stats = data ? [
    { label: 'Total leads', value: String(data.leads), change: 'Live organization total', icon: Users },
    { label: 'Active opportunities', value: String(data.openOpportunities), change: 'Currently open', icon: Target, tone: 'violet' as const },
    { label: 'Open pipeline', value: money(data.openPipelineValue), change: 'Unweighted opportunity value', icon: CircleDollarSign, tone: 'green' as const },
    { label: 'Companies', value: String(data.companies), change: `${data.contacts} contacts`, icon: Building2, tone: 'amber' as const },
  ] : [];
  return <div className="space-y-7"><div className="flex flex-wrap items-end justify-between gap-4"><div><div className="text-xs font-semibold uppercase tracking-[.15em] text-blue-600">ClientSphere workspace</div><h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Sales overview</h1><p className="mt-1 text-sm text-slate-500">A live view of your organization&apos;s CRM data.</p></div><Link href="/leads" className="rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700">Add a lead <span aria-hidden>→</span></Link></div>
    {error && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">{error} The CRM service may be unavailable; refresh after checking the API.</div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{data ? stats.map(s => <StatCard key={s.label} label={s.label} value={s.value} change={s.change} icon={s.icon} tone={s.tone}/>) : Array.from({length:4}, (_,i) => <div key={i} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"/>)}</div>
    <div className="grid gap-5 md:grid-cols-2"><section className="rounded-2xl border border-slate-200 bg-white p-6"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600"><Contact size={18}/></div><div><h2 className="text-sm font-semibold text-slate-900">Customer relationships</h2><p className="mt-1 text-xs text-slate-500">Contacts connected to your accounts</p></div></div><div className="mt-5 text-3xl font-semibold text-slate-900">{data?.contacts ?? '—'}</div><Link href="/contacts" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">Explore contacts <ArrowRight size={13}/></Link></section>
    <section className="rounded-2xl border border-slate-200 bg-white p-6"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600"><Activity size={18}/></div><div><h2 className="text-sm font-semibold text-slate-900">Closed-won value</h2><p className="mt-1 text-xs text-slate-500">Total value of won opportunities</p></div></div><div className="mt-5 text-3xl font-semibold text-slate-900">{data ? money(data.wonValue) : '—'}</div><Link href="/opportunities" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">View opportunities <ArrowRight size={13}/></Link></section></div>
    <p className="text-center text-[10px] text-slate-400">Metrics are fetched from the authenticated CRM API and scoped to your organization.</p>
  </div>;
}
