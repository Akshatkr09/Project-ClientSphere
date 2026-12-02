'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
type SessionUser = { id: string; name: string; email: string; role: string; organizationId: string };
export function WorkspaceAuth({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(true);
  const isLogin = pathname === '/login';
  useEffect(() => {
    let active = true;
    async function verify() {
      try {
        const response = await fetch('/api/auth/session', { cache: 'no-store' });
        const result = await response.json();
        if (!active) return;
        if (response.ok && result.user) {
          setUser(result.user);
          if (isLogin) router.replace('/');
        } else {
          setUser(null);
          if (!isLogin) router.replace('/login');
        }
      } catch {
        if (active) { setUser(null); if (!isLogin) router.replace('/login'); }
      } finally { if (active) setChecking(false); }
    }
    setChecking(true); void verify();
    return () => { active = false; };
  }, [pathname, isLogin, router]);
  if (isLogin) return <>{children}</>;
  if (checking || !user) return <div className="grid min-h-screen place-items-center bg-slate-50"><div className="text-center"><div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600"/><p className="mt-4 text-sm text-slate-500">Verifying your ClientSphere session…</p></div></div>;
  return <AppShell user={user}>{children}</AppShell>;
}
