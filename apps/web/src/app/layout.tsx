import type { Metadata } from 'next';
import './globals.css';
import { WorkspaceAuth } from '@/components/workspace-auth';
export const metadata: Metadata = { title: 'ClientSphere | CRM Workspace', description: 'Enterprise CRM and sales pipeline workspace.' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><WorkspaceAuth>{children}</WorkspaceAuth></body></html>;
}
