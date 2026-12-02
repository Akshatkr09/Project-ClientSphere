'use client';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Command, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@clientsphere.local');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    if (!email.trim() || !password) { setError('Please enter your email and password.'); return; }
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? 'Unable to sign in.'); return; }
      router.replace('/'); router.refresh();
    } catch { setError('Unable to connect. Please try again.'); }
    finally { setLoading(false); }
  }
  return <main className="grid min-h-screen bg-white lg:grid-cols-2">
    <section className="flex items-center justify-center px-6 py-12"><div className="w-full max-w-md">
      <div className="mb-10 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-white"><Command size={23}/></div><div><h1 className="text-xl font-bold text-slate-900">ClientSphere</h1><p className="text-xs tracking-wider text-slate-500">CRM WORKSPACE</p></div></div>
      <h2 className="text-3xl font-bold tracking-tight text-slate-900">Welcome back</h2><p className="mt-2 text-sm text-slate-500">Sign in to continue to your sales workspace.</p>
      <form onSubmit={handleSubmit} className="mt-9 space-y-5">
        <label className="block"><span className="text-xs font-semibold text-slate-700">Work email</span><span className="mt-2 flex items-center gap-3 rounded-lg border border-slate-200 px-3.5 py-3 focus-within:border-blue-500"><Mail size={17} className="text-slate-400"/><input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} className="w-full text-sm outline-none" placeholder="you@company.com"/></span></label>
        <label className="block"><span className="text-xs font-semibold text-slate-700">Password</span><span className="mt-2 flex items-center gap-3 rounded-lg border border-slate-200 px-3.5 py-3 focus-within:border-blue-500"><LockKeyhole size={17} className="text-slate-400"/><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" required minLength={8} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} className="w-full text-sm outline-none" placeholder="Enter your password"/><button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="text-slate-400 hover:text-slate-700">{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">{error}</div>}
        <button type="submit" disabled={loading} className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Signing in…' : 'Sign in to workspace'}</button>
      </form>
      <div className="mt-7 rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-700">Local development account</p><p className="mt-2 text-xs text-slate-600">Email: <code>admin@clientsphere.local</code></p><p className="mt-1 text-xs text-slate-600">Password: <code>ChangeMe123!</code></p><p className="mt-2 text-[10px] leading-4 text-slate-400">Development credentials only. Change or remove seeded accounts before any public deployment.</p></div>
    </div></section>
    <aside className="relative hidden overflow-hidden bg-slate-950 px-14 py-16 text-white lg:flex lg:flex-col lg:justify-between"><div className="absolute -right-28 -top-24 h-96 w-96 rounded-full bg-blue-600/30 blur-3xl"/><div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl"/><div className="relative"><div className="text-xs font-semibold uppercase tracking-[.22em] text-blue-300">One workspace. Every relationship.</div><h2 className="mt-8 max-w-lg text-5xl font-semibold leading-tight tracking-tight">Your business,<br/>connected.</h2><p className="mt-6 max-w-md text-sm leading-7 text-slate-300">Build stronger relationships, bring your sales process into focus, and move every opportunity forward.</p></div><div className="relative grid grid-cols-2 gap-3"><div className="rounded-2xl border border-white/10 bg-white/5 p-5"><div className="text-2xl font-semibold">360°</div><div className="mt-1 text-xs text-slate-400">Customer context</div></div><div className="rounded-2xl border border-white/10 bg-white/5 p-5"><div className="text-2xl font-semibold">One</div><div className="mt-1 text-xs text-slate-400">Connected pipeline</div></div></div><p className="relative text-[10px] text-slate-500">ClientSphere · Enterprise CRM workspace</p></aside>
  </main>;
}
