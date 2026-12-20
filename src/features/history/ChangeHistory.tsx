import { useState } from 'react';
import {
  Clock3,
  GitCommitHorizontal,
  History,
  LoaderCircle,
} from 'lucide-react';

import type { Change } from '../../types/api';
import { AnalysisStatus } from '../changes/AnalysisStatus';
import { CommitResult } from '../commits/CommitResult';
import { FailedDiffEditor } from '../changes/FailedDiffEditor';
import { Button } from '../../components/ui/Button';
import { RequestState } from '../../components/ui/RequestState';

interface ChangeHistoryProps {
  changes?: Change[];
  isLoading?: boolean;
  error?: string | null;
  controls?: ReturnType<typeof import('../../hooks/useBranchChanges').useBranchChanges>;
}

export function ChangeHistory({ changes = [], isLoading, error, controls }: ChangeHistoryProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  return (
    <section className="rounded-xl border border-border bg-surface p-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
          <History size={19} />
        </div>

        <div>
          <h3 className="text-sm font-semibold text-text-primary">
            История изменений
          </h3>

          <p className="mt-1 text-xs text-text-muted">
            Изменения текущей ветки
          </p>
        </div>
      </div>

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 py-6 text-sm text-text-secondary"
        >
          <LoaderCircle
            size={17}
            className="animate-spin text-accent"
          />

          Загрузка истории...
        </div>
      )}

      {!isLoading && error && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-soft p-4"
        >
          <p className="wrap-anywhere text-sm text-danger">
            {error}
          </p>
        </div>
      )}

      {!isLoading && !error && changes.length === 0 && (
        <div className="rounded-lg border border-dashed border-border bg-background px-4 py-8 text-center">
          <Clock3
            size={23}
            className="mx-auto mb-3 text-text-muted"
          />

          <p className="text-sm text-text-secondary">
            История пока пуста
          </p>

          <p className="mt-2 text-xs leading-5 text-text-muted">
            Здесь появятся изменения после их добавления в ветку.
          </p>
        </div>
      )}

      {!isLoading && !error && changes.length > 0 && (
        <div className="space-y-2">
          {changes.map(change => {
            const selected = controls?.selectedId === change.id;
            const editing = editingId === change.id;
            const failed = change.analysis.status === 'failed';
            return (
              <article key={change.id} className={`rounded-lg border p-3 ${selected ? 'border-accent' : 'border-border'} bg-background`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button type="button" aria-pressed={selected} disabled={!controls || controls.actionsBusy}
                    onClick={() => controls?.select(change.id)}
                    className="flex items-center gap-2 text-xs font-medium hover:text-accent">
                    <GitCommitHorizontal size={15} className="text-accent" />
                    Изменение №{change.sequence_number}
                    <span className="sr-only">Анализ: {failed ? 'ошибка' : change.analysis.status === 'done' ? 'готов' : 'выполняется'}</span>
                  </button>
                  <time className="text-xs text-text-muted" dateTime={change.created_at}>
                    {new Date(change.created_at).toLocaleDateString('ru-RU')}
                  </time>
                </div>
                <AnalysisStatus change={change} />
                {controls && change.analysis.status === 'done' &&
                  <CommitResult change={change} onSaved={controls.saveCommit} />}
                {!controls && <p>{change.commit?.message ?? 'Сообщение коммита недоступно'}</p>}
                {controls && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {failed && <>
                      <Button size="sm" disabled={controls.actionsBusy || editing}
                        onClick={() => void controls.retryAnalysis(change)}>
                        Повторить анализ
                      </Button>
                      <Button size="sm" variant="secondary" disabled={controls.actionsBusy || editing}
                        onClick={() => setEditingId(change.id)}>Исправить diff</Button>
                    </>}
                    <button type="button" className="ml-auto py-1 text-xs text-text-secondary hover:text-danger disabled:opacity-50"
                      disabled={controls.actionsBusy} onClick={() => void controls.deleteChange(change)}>
                      {controls.deleting && controls.actionId === change.id ? 'Удаляем…' : 'Удалить изменение'}
                    </button>
                  </div>
                )}
                {controls && failed && editing && (
                  <FailedDiffEditor initialDiff={controls.submittedDiffs[change.id]} busy={controls.actionsBusy}
                    saving={controls.replacing} error={controls.actionId === change.id ? controls.replaceError : null}
                    onCancel={() => setEditingId(null)}
                    onSave={async rawDiff => {
                      if (await controls.replaceDiff(change, rawDiff)) setEditingId(null);
                    }} />
                )}
                {controls?.actionId === change.id && <>
                  <RequestState error={controls.analysisRetryError} />
                  <RequestState error={controls.deleteError && `Не удалось удалить изменение. ${controls.deleteError}`} />
                </>}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
