import type { Branch, Workspace } from '../../types/api';
import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { resources, loadAll } from '../../api/resources';
import { useCallback } from 'react';
import { useResource } from '../../hooks/useResource';

interface AppLayoutProps {
  showClosed?: boolean;
  children: ReactNode | ((workspace?: Workspace) => ReactNode);
  workspaces?: Workspace[];
  branches?: Branch[];
  activeWorkspaceId?: string;
}

export function AppLayout({ children, showClosed, workspaces, branches, activeWorkspaceId }: AppLayoutProps) {
  const loadWorkspaces = useCallback((signal: AbortSignal) =>
    workspaces ? Promise.resolve(workspaces) : loadAll(offset => resources.workspaces(offset, signal), signal),
  [workspaces]);
  const allWorkspaces = useResource(loadWorkspaces);
  const loadBranches = useCallback((signal: AbortSignal) => {
    if (branches !== undefined || !activeWorkspaceId) return Promise.resolve([]);
    return loadAll(offset => resources.branches(activeWorkspaceId, offset, signal), signal);
  }, [activeWorkspaceId, branches]);
  const branchPage = useResource(loadBranches);
  const workspaceList = workspaces ?? allWorkspaces.data ?? [];
  const activeWorkspace = workspaceList.find(workspace => workspace.id === activeWorkspaceId);
  return (
    <div className="flex min-h-screen bg-background text-text-primary max-md:flex-col max-md:[&>aside]:h-auto max-md:[&>aside]:w-full">
      <Sidebar showClosed={showClosed} workspaces={workspaceList} branches={branches ?? branchPage.data ?? []}
        activeWorkspaceId={activeWorkspaceId} />

      <main className="min-w-0 flex-1">
        {typeof children === 'function' ? children(activeWorkspace) : children}
      </main>
    </div>
  );
}
