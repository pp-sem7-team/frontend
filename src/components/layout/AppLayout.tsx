import type { Branch, Workspace } from '../../types/api';
import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';

interface AppLayoutProps {
  children: ReactNode;
  workspaces?: Workspace[];
  branches?: Branch[];
  activeWorkspaceId?: string;
}

export function AppLayout({ children, workspaces, branches, activeWorkspaceId }: AppLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background text-text-primary max-md:flex-col max-md:[&>aside]:h-auto max-md:[&>aside]:w-full">
      <Sidebar workspaces={workspaces} branches={branches} activeWorkspaceId={activeWorkspaceId} />

      <main className="min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}
