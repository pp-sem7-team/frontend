import { Button } from '../components/ui/Button';
import { Link, useParams } from 'react-router';
import { useCallback, useState } from 'react';
import { resources } from '../api/resources';
import { useResource } from '../hooks/useResource';
import { historyPageSize, useBranchChanges } from '../hooks/useBranchChanges';
import { RequestState } from '../components/ui/RequestState';
import { Pagination } from '../components/ui/Pagination';

import { AppLayout } from '../components/layout/AppLayout';
import { DiffInput } from '../features/changes/DiffInput';
import { ChangeWatch } from '../features/history/ChangeWatch';
import { ChangeHistory } from '../features/history/ChangeHistory';
import { PullRequestResult } from '../features/pull-requests/PullRequestResult';

export function BranchWorkspacePage() {
  const { branchId = '' } = useParams<{ branchId: string }>();
  return <BranchContent key={branchId} branchId={branchId} />;
}
function BranchContent({ branchId }: { branchId: string }) {
  const load = useCallback((signal: AbortSignal) => resources.branch(branchId, signal), [branchId]);
  const branch = useResource(load);
  const currentBranch = branch.data;
  const changes = useBranchChanges(branchId);
  const [view, setView] = useState('Рабочая область');
  const page = changes.changes.slice(changes.offset, changes.offset + historyPageSize);
  return (
    <AppLayout activeWorkspaceId={currentBranch?.workspace_id}>{workspace => (
      <div className="flex min-h-screen min-w-0 flex-col">
        {/* Верхняя панель */}
        <header className="border-b border-border">
          <div className="flex min-h-[64px] items-center justify-between gap-4 px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Link to={currentBranch ? `/workspaces/${currentBranch.workspace_id}` : '/workspaces'}
                title={workspace?.name} className="max-w-[45%] truncate text-sm text-text-secondary hover:underline">
                {workspace?.name ?? 'Рабочая область'}
              </Link>

              <span className="text-text-muted">/</span>

              <h1 className="truncate font-mono text-sm font-semibold text-text-primary">
                {currentBranch?.name ?? 'Ветка'}
              </h1>

              {currentBranch && (
                <span
                  className={[
                    'shrink-0 rounded-full px-2.5 py-1',
                    'text-xs font-medium',
                    currentBranch.status === 'active'
                      ? 'bg-success-soft text-success'
                      : 'bg-surface-hover text-text-muted',
                  ].join(' ')}
                >
                  {currentBranch.status === 'active'
                    ? 'Активна'
                    : 'Закрыта'}
                </span>
              )}
            </div>
          </div>
          <nav aria-label="Разделы ветки" className="flex flex-wrap gap-4 px-4 text-xs">
            {['Рабочая область', 'История изменений', 'PR'].map(label => (
              <button key={label} aria-pressed={view === label} onClick={() => setView(label)}
                className={`border-b-2 pb-3 ${view === label ? 'border-accent' : 'border-transparent text-text-secondary'}`}>
                {label}
              </button>
            ))}
          </nav>
        </header>

        {/* Основное содержимое */}
        <div className="min-w-0 flex-1 p-4">
          <RequestState loading={branch.loading} error={branch.error} retry={branch.reload} />
          {currentBranch && <div
            className={[
              'grid min-h-[calc(100vh-180px)]',
              view !== 'Рабочая область' ? 'mx-auto max-w-3xl grid-cols-1' : 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.3fr)]',
              'gap-3',
            ].join(' ')}
          >
            {/* Левая колонка — ввод изменений */}
            <div hidden={view !== 'Рабочая область'} className="min-w-0">
              <DiffInput onAnalyze={changes.submit} isAnalyzing={changes.submitting} disabled={currentBranch.status === 'closed'} />
              {currentBranch.status === 'closed' && <p role="status" className="mt-3 text-sm text-text-muted">Ветка закрыта. Отправка изменений недоступна.</p>}
              <RequestState error={changes.submitError} />
            </div>
            <div hidden={view === 'PR'} className="min-w-0">
              {changes.watched.map(change => (
                <ChangeWatch key={change.id} change={change} loadingDetail={change.id === changes.selectedId && changes.detailLoading} onDetail={changes.receiveDetail} />
              ))}
              <ChangeHistory changes={page} controls={changes} isLoading={changes.history.loading} error={changes.history.error} />
              {changes.history.error && <Button variant="ghost" onClick={changes.history.reload}>Повторить загрузку истории</Button>}
              {changes.history.data && <Pagination offset={changes.offset} count={page.length} total={changes.changes.length} onPage={changes.setOffset} />}
            </div>

            {/* Правая колонка — Pull Request */}
            <div hidden={view === 'История изменений'} className="min-w-0">
              <PullRequestResult branchId={branchId} readiness={changes.readiness} />
            </div>
          </div>}
        </div>
      </div>
    )}</AppLayout>
  );
}
