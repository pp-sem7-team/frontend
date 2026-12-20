import { Button } from '../components/ui/Button';
import { AnalysisStatus } from '../features/changes/AnalysisStatus';
import { Link, useParams } from 'react-router';
import { useCallback, useState } from 'react';
import { resources } from '../api/resources';
import { useResource } from '../hooks/useResource';
import { historyPageSize, useBranchChanges } from '../hooks/useBranchChanges';
import { RequestState } from '../components/ui/RequestState';
import { Pagination } from '../components/ui/Pagination';

import { AppLayout } from '../components/layout/AppLayout';
import { FailedDiffEditor } from '../features/changes/FailedDiffEditor';
import { DiffInput } from '../features/changes/DiffInput';
import { CommitResult } from '../features/commits/CommitResult';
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
  const [editingDiffId, setEditingDiffId] = useState<string | null>(null);
  const page = changes.changes.slice(changes.offset, changes.offset + historyPageSize);
  return (
    <AppLayout>
      <div className="flex min-h-screen min-w-0 flex-col">
        {/* Верхняя панель */}
        <header className="border-b border-border">
          <div className="flex min-h-[64px] items-center justify-between gap-4 px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Link to={currentBranch ? `/workspaces/${currentBranch.workspace_id}` : '/workspaces'} className="text-sm text-text-secondary hover:underline">
                Рабочая область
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
        </header>

        {/* Основное содержимое */}
        <div className="min-w-0 flex-1 p-4">
          <RequestState loading={branch.loading} error={branch.error} retry={branch.reload} />
          {currentBranch && <div
            className={[
              'grid min-h-[calc(100vh-180px)]',
              'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.3fr)]',
              'gap-3',
            ].join(' ')}
          >
            {/* Левая колонка — ввод изменений */}
            <div className="min-w-0">
              <DiffInput onAnalyze={changes.submit} isAnalyzing={changes.submitting} disabled={currentBranch.status === 'closed'} />
              {currentBranch.status === 'closed' && <p role="status" className="mt-3 text-sm text-text-muted">Ветка закрыта. Отправка изменений недоступна.</p>}
              <RequestState error={changes.submitError} />
              {changes.watched.map(change => (
                <ChangeWatch key={change.id} change={change} loadingDetail={change.id === changes.selectedId && changes.detailLoading} onDetail={changes.receiveDetail} />
              ))}
              {changes.selected && (
                <div className="mt-3 space-y-3">
                  {!changes.detailLoading && <AnalysisStatus change={changes.selected} />}
                  <div className="flex flex-wrap gap-2">
                    {changes.selected.analysis.status === 'failed' && !changes.detailLoading && (
                      <>
                        <Button
                          size="sm" disabled={changes.actionsBusy || editingDiffId === changes.selected.id}
                          onClick={() => changes.selected && void changes.retryAnalysis(changes.selected)}
                        >
                          {changes.retryingAnalysis ? 'Запускаем анализ…' : 'Повторить анализ'}
                        </Button>
                        <Button
                          size="sm" variant="secondary" disabled={changes.actionsBusy || editingDiffId === changes.selected.id}
                          onClick={() => setEditingDiffId(changes.selectedId)}
                        >
                          Исправить diff
                        </Button>
                      </>
                    )}
                    <Button
                      size="sm" variant="ghost" disabled={changes.actionsBusy}
                      onClick={() => changes.selected && void changes.deleteChange(changes.selected)}
                    >
                      {changes.deleting ? 'Удаляем…' : 'Удалить изменение'}
                    </Button>
                  </div>
                  {changes.selected.analysis.status === 'failed' && editingDiffId === changes.selected.id && (
                    <FailedDiffEditor
                      key={`diff-${changes.selected.id}`} initialDiff={changes.selectedDiff} busy={changes.actionsBusy}
                      saving={changes.replacing} error={changes.replaceError}
                      onCancel={() => setEditingDiffId(null)}
                      onSave={async rawDiff => {
                        if (changes.selected && await changes.replaceDiff(changes.selected, rawDiff)) {
                          setEditingDiffId(current => current === changes.selectedId ? null : current);
                        }
                      }}
                    />
                  )}
                  <RequestState error={changes.analysisRetryError} />
                  <RequestState error={changes.deleteError && `Не удалось удалить изменение. ${changes.deleteError}`} />
                  {!changes.detailLoading && <CommitResult key={changes.selected.id} change={changes.selected} onSaved={changes.saveCommit} />}
                </div>
              )}
            </div>

            {/* Центральная колонка — история */}
            <div className="min-w-0">
              <ChangeHistory changes={page} isLoading={changes.history.loading} error={changes.history.error} selectedChangeId={changes.selectedId} onSelectChange={id => {
                if (id !== changes.selectedId) setEditingDiffId(null);
                changes.select(id);
              }} />
              {changes.history.error && <Button variant="ghost" onClick={changes.history.reload}>Повторить загрузку истории</Button>}
              {changes.history.data && <Pagination offset={changes.offset} count={page.length} total={changes.changes.length} onPage={changes.setOffset} />}
            </div>

            {/* Правая колонка — Pull Request */}
            <div className="min-w-0">
              <PullRequestResult branchId={branchId} readiness={changes.readiness} />
            </div>
          </div>}
        </div>
      </div>
    </AppLayout>
  );
}
