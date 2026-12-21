import { Plus } from 'lucide-react';
import { useParams } from 'react-router';

import { AppLayout } from '../components/layout/AppLayout';
import { AppHeader } from '../components/layout/AppHeader';
import { Button } from '../components/ui/Button';
import { BranchList } from '../features/branches/BranchList';

import { useCallback, useState } from 'react';
import { resources, loadAll } from '../api/resources';
import { useResource } from '../hooks/useResource';
import { CreateResourceForm } from '../components/ui/CreateResourceForm';
import { Pagination } from '../components/ui/Pagination';
import { RequestState } from '../components/ui/RequestState';

export function WorkspacePage() {
  const { workspaceId = '' } = useParams<{ workspaceId: string }>();
  return <WorkspaceContent key={workspaceId} workspaceId={workspaceId} />;
}
const emptyBranches: import('../types/api').Branch[] = [];

function WorkspaceContent({ workspaceId }: { workspaceId: string }) {
  const [requestedOffset, setOffset] = useState(0);
  const [creating, setCreating] = useState(false);
  const loadWorkspace = useCallback((signal: AbortSignal) => resources.workspace(workspaceId, signal), [workspaceId]);
  const workspace = useResource(loadWorkspace);
  const load = useCallback((signal: AbortSignal) =>
    loadAll(offset => resources.branches(workspaceId, offset, signal), signal), [workspaceId]);
  const branches = useResource(load);
  const [showClosed, setShowClosed] = useState(() => sessionStorage.getItem('gitmind.closed') === 'true');
  const visible = branches.data?.filter(branch => showClosed || branch.status === 'active') ?? [];
  const offset = Math.min(requestedOffset, Math.max(0, Math.ceil(visible.length / 10) - 1) * 10);
  const page = visible.slice(offset, offset + 10);
  const workspaceName = workspace.data?.name ?? 'Рабочая область';
  return (
    <AppLayout branches={branches.data ?? emptyBranches} activeWorkspaceId={workspaceId} showClosed={showClosed}>
      <AppHeader
        title={workspaceName}
        description="Ветки и история изменений рабочей области"
        actions={<div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-text-secondary">
            <input type="checkbox" checked={showClosed} onChange={event => {
              setShowClosed(event.target.checked);
              sessionStorage.setItem('gitmind.closed', String(event.target.checked));
              setOffset(0);
            }} />
            Показывать закрытые ветки
          </label>
          <Button
            leftIcon={<Plus size={16} />}
            onClick={() => setCreating(true)}
            disabled={creating || !workspace.data}
          >
            Новая ветка
          </Button>
        </div>}
      />

      <div className="px-4 py-6 sm:px-8 sm:py-9">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold text-text-primary">
              Ветки
            </h2>

            <p className="mt-2 text-sm text-text-secondary">
              Управляйте ветками и анализируйте изменения.
            </p>
          </div>
        </div>

        <RequestState loading={workspace.loading} error={workspace.error} retry={workspace.reload} />
        {workspace.data && <>
          {creating && <CreateResourceForm label="Имя ветки" onClose={() => setCreating(false)} onCreate={async name => {
            await resources.createBranch(workspaceId, name);
            setOffset(0); branches.reload();
          }} />}
          <RequestState loading={branches.loading} error={branches.error} retry={branches.reload} />
          {!branches.loading && !branches.error && branches.data && <>
            {!visible.length && branches.data.length ? <p>Все ветки закрыты. Включите показ закрытых веток.</p> :
              <BranchList branches={page} onChanged={branches.reload} />}
            <Pagination offset={offset} count={page.length} total={visible.length} onPage={setOffset} />
          </>}
        </>}
      </div>
    </AppLayout>
  );
}
