'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Activity, BarChart3, Building2, CheckSquare, CircleHelp, Command, Contact, LayoutDashboard, LogOut, Settings2, Target, Users, Zap } from 'lucide-react';
import type { ReactNode } from 'react';

type SessionUser = { id: string; name: string; email: string; role: string; organizationId: string };
const nav = [
  { label: 'Workspace', items: [{ href: '/', label: 'Overview', icon: LayoutDashboard }, { href: '/leads', label: 'Leads', icon: Users }, { href: '/contacts', label: 'Contacts', icon: Contact }, { href: '/companies', label: 'Companies', icon: Building2 }] },
  { label: 'Sales', items: [{ href: '/opportunities', label: 'Opportunities', icon: Target }, { href: '/activities', label: 'Activities', icon: Activity }, { href: '/tasks', label: 'Tasks', icon: CheckSquare }] },
  { label: 'Insights', items: [{ href: '/reports', label: 'Reports', icon: BarChart3 }, { href: '/automation', label: 'Automation', icon: Zap }] },
];
export function AppShell({ children, user }: { children: ReactNode; user: SessionUser }) {
  const pathname = usePathname(); const router = useRouter();
  const initials = user.name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();
  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login'); router.refresh();
  }
  return <div className="min-h-screen md:flex">
    <aside className="hidden md:flex md:w-[248px] md:flex-col border-r border-slate-200 bg-white px-4 py-5">
      <Link href="/" className="mb-9 flex items-center gap-3 px-2"><div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white"><Command size={21}/></div><div><div className="font-bold tracking-tight text-slate-900">ClientSphere</div><div className="text-[11px] text-slate-500">CRM WORKSPACE</div></div></Link>
      <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="text-xs font-semibold text-slate-800">{user.name}</div><div className="mt-1 truncate text-[11px] text-slate-500">{user.email}</div></div>
      <nav className="flex-1 space-y-6">{nav.map(group => <div key={group.label}><div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">{group.label}</div><div className="space-y-1">{group.items.map(item => { const active = pathname === item.href; const Icon = item.icon; return <Link key={item.href} href={item.href} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition ${active ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}><Icon size={17}/>{item.label}</Link>; })}</div></div>)}</nav>
      <div className="mt-6 border-t border-slate-100 pt-4"><Link href="/settings" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-50"><Settings2 size={17}/>Settings</Link><div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{initials}</div><div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold">{user.name}</div><div className="text-[10px] text-slate-500">{user.role.replaceAll('_', ' ').toLowerCase()}</div></div><button onClick={logout} aria-label="Sign out" title="Sign out" className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-red-600"><LogOut size={16}/></button></div></div>
    </aside>
    <div className="min-w-0 flex-1"><header className="flex h-[70px] items-center justify-between border-b border-slate-200 bg-white px-5 md:px-9"><div><div className="text-xs text-slate-400">Workspace / <span className="text-slate-600">{nav.flatMap(g => g.items).find(i => i.href === pathname)?.label ?? 'Overview'}</span></div><div className="mt-1 text-[13px] font-semibold text-slate-800">Good day, {user.name.split(' ')[0]} <span aria-hidden>✦</span></div></div><div className="flex items-center gap-3"><span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-700 sm:inline-flex">● API-connected workspace</span><div title={user.email} className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">{initials}</div></div></header><main className="mx-auto max-w-[1500px] p-5 md:p-9">{children}</main></div>
  </div>;
}
