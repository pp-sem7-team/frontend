import { useSearchParams } from 'react-router';
import { Plus } from 'lucide-react';

import { AppLayout } from '../components/layout/AppLayout';
import { AppHeader } from '../components/layout/AppHeader';
import { Button } from '../components/ui/Button';
import { WorkspaceList } from '../features/workspaces/WorkspaceList';

import { useCallback, useState } from 'react';
import { resources, loadAll } from '../api/resources';
import { useResource } from '../hooks/useResource';
import { CreateResourceForm } from '../components/ui/CreateResourceForm';
import { Pagination } from '../components/ui/Pagination';
import { RequestState } from '../components/ui/RequestState';

export function WorkspacesPage() {
  const [requestedOffset, setOffset] = useState(0);
  const [params, setParams] = useSearchParams();
  const creating = params.has('create');
  const setCreating = (open: boolean) => setParams(open ? { create: '1' } : {});
  const load = useCallback((signal: AbortSignal) =>
    loadAll(offset => resources.workspaces(offset, signal), signal), []);
  const { data, loading, error, reload } = useResource(load);
  const offset = Math.min(requestedOffset, Math.max(0, Math.ceil((data?.length ?? 0) / 10) - 1) * 10);
  return (
    <AppLayout workspaces={data ?? undefined}>
      <AppHeader
        title="Рабочие области"
        description="Репозитории, контекст веток и работа с ИИ"
        actions={<div className="flex flex-wrap items-center gap-3">
          <Button
            leftIcon={<Plus size={16} />}
            onClick={() => setCreating(true)}
            disabled={creating}
          >
            Новая рабочая область
          </Button>
        </div>}
      />

      <div className="px-4 py-6 sm:px-8 sm:py-9">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">
              Рабочие области
            </h2>

            <p className="mt-2 text-sm text-text-secondary">
              Управляйте рабочими областями и контекстом разработки.
            </p>
          </div>
        </div>

        {creating && <CreateResourceForm label="Имя рабочей области" onClose={() => setCreating(false)} onCreate={async name => {
          await resources.createWorkspace(name);
          setOffset(0); reload();
        }} />}
        <RequestState loading={loading} error={error} retry={reload} />
        {!loading && !error && data && <>
          <WorkspaceList onChanged={reload} workspaces={data.slice(offset, offset + 10)} />
          {!creating && <button className="mt-4 w-full rounded-xl border border-dashed border-border p-5 text-left text-sm hover:border-accent"
            onClick={() => setCreating(true)}>＋ Новая рабочая область</button>}
          <Pagination offset={offset} count={data.slice(offset, offset + 10).length} total={data.length} onPage={setOffset} />
        </>}
      </div>
    </AppLayout>
  );
}
