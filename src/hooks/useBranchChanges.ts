import { useCallback, useRef, useState } from 'react';
import { resources } from '../api/resources';
import { ApiError } from '../api/client';
import { analysisReadiness, loadChangePages, sameResult } from '../api/generation';
import { useResource } from './useResource';
import { useMutation } from './useGeneration';
import type { Change, Commit } from '../types/api';

export const historyPageSize = 10;

export function useBranchChanges(branchId: string) {
  const [requestedOffset, setOffset] = useState(0);
  const load = useCallback((signal: AbortSignal) =>
    loadChangePages((page, requestSignal) => resources.changes(branchId, page, requestSignal), signal),
  [branchId]);
  const history = useResource(load);
  const [updates, setUpdates] = useState<Partial<Record<string, Change | null>>>({});
  const [submittedDiffs, setSubmittedDiffs] = useState<Partial<Record<string, string>>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const previousCommits = useRef(new Map<string, Commit | null>());
  const [actionId, setActionId] = useState<string | null>(null);
  const submission = useMutation('Ветка закрыта. Добавить изменение нельзя.');
  const analysisRetry = useMutation('Состояние анализа изменилось.');
  const diffReplacement = useMutation('Diff можно заменить только после неудачного анализа.');
  const deletion = useMutation('Не удалось удалить изменение.');
  const actionsBusy = deletion.busy || analysisRetry.busy || diffReplacement.busy;

  const changes = history.data?.filter(change => updates[change.id] !== null)
    .map(change => updates[change.id] ?? change) ?? [];
  const offset = Math.min(requestedOffset, lastPageOffset(changes.length));

  const selected = selectedId ? updates[selectedId] ?? changes.find(change => change.id === selectedId) : null;
  const candidates = selected && !changes.some(change => change.id === selected.id)
    ? [...changes, selected]
    : changes;
  const detailLoading = Boolean(selectedId && selectedId !== detailId);
  const watched = candidates.filter(change =>
    (change.id === selectedId && detailLoading) ||
    change.analysis.status === 'pending' || change.commit?.status === 'pending');

  function select(changeId: string) {
    if (changeId === selectedId) return;
    const change = changes.find(item => item.id === changeId);
    if (change) save(change);
    setDetailId(null);
    setSelectedId(changeId);
  }

  function save(change: Change) {
    setUpdates(previous => previous[change.id] === null ? previous : { ...previous, [change.id]: change });
  }

  function saveCommit(change: Change, commit: Commit) {
    if (commit.status === 'pending') previousCommits.current.set(change.id, change.commit);
    save({ ...change, commit });
  }

  function receiveDetail(change: Change) {
    // Keep the 202 state while a GET still returns the pre-generation snapshot.
    const previous = previousCommits.current.get(change.id);
    const current = updates[change.id]?.commit;
    if (previousCommits.current.has(change.id) && current?.status === 'pending' &&
        (!change.commit || (previous && sameResult(previous, change.commit)))) {
      change = { ...change, commit: current };
    } else if (change.commit?.status !== 'pending') {
      previousCommits.current.delete(change.id);
    }
    save(change);
    if (change.id === selectedId) setDetailId(change.id);
    return change;
  }

  async function submit(rawDiff: string) {
    if (!rawDiff.trim()) return false;
    return submission.run(signal => resources.submitDiff(branchId, rawDiff, signal), change => {
      save(change);
      setSubmittedDiffs(previous => ({ ...previous, [change.id]: rawDiff }));
      setDetailId(null);
      setSelectedId(change.id);
      setOffset(0);
      history.reload();
    });
  }

  function retryAnalysis(change: Change) {
    if (actionsBusy || change.analysis.status !== 'failed') return Promise.resolve(false);
    setActionId(change.id);
    return analysisRetry.run(async signal => {
      try {
        return await resources.retryAnalysis(change.id, signal);
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          return resources.change(change.id, signal);
        }
        throw error;
      }
    }, save);
  }

  function replaceDiff(change: Change, rawDiff: string) {
    if (actionsBusy || change.analysis.status !== 'failed') return Promise.resolve(false);
    setActionId(change.id);
    return diffReplacement.run(signal => resources.replaceDiff(change.id, rawDiff, signal), updated => {
      save(updated);
      setSubmittedDiffs(previous => ({ ...previous, [updated.id]: rawDiff }));
    });
  }

  function deleteChange(change: Change) {
    if (actionsBusy || !window.confirm(`Удалить изменение №${change.sequence_number} вместе с анализом и коммитом?`)) {
      return Promise.resolve(false);
    }
    setActionId(change.id);
    return deletion.run(signal => resources.deleteChange(change.id, signal), () => {
      setUpdates(previous => ({ ...previous, [change.id]: null }));
      setSubmittedDiffs(previous => {
        const next = { ...previous };
        delete next[change.id];
        return next;
      });
      previousCommits.current.delete(change.id);
      setSelectedId(current => current === change.id ? null : current);
      setDetailId(current => current === change.id ? null : current);
      setOffset(current => Math.min(current, lastPageOffset(changes.filter(item => item.id !== change.id).length)));
      history.reload();
    });
  }

  const readiness = submission.busy || actionsBusy || history.loading
    ? 'Проверяем изменения ветки…'
    : history.error ? 'Загрузите историю, чтобы проверить анализ изменений.'
      : analysisReadiness(changes);

  return {
    history, changes, watched, selected, selectedId, select, detailLoading, receiveDetail, saveCommit,
    offset, setOffset, readiness, submit, submitting: submission.busy, submitError: submission.error,
    retryAnalysis, retryingAnalysis: analysisRetry.busy, analysisRetryError: analysisRetry.error,
    deleteChange, deleting: deletion.busy, deleteError: deletion.error,
    replaceDiff, replacing: diffReplacement.busy, replaceError: diffReplacement.error,
    submittedDiffs, actionId, actionsBusy,
  };
}

function lastPageOffset(total: number) {
  return Math.max(0, Math.ceil(total / historyPageSize) - 1) * historyPageSize;
}
