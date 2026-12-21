import { ApiError } from './client';
import { api } from '../auth/session';
import type { Branch, Change, Commit, CommitEdit, PaginatedResponse, PullRequest, PullRequestEdit, Workspace } from '../types/api';
const id = encodeURIComponent;
const commitPath = (changeId: string) => `/changes/${id(changeId)}/commit`;
const pullRequestPath = (branchId: string) => `/branches/${id(branchId)}/pull-request`;
const page = (offset: number) => `?limit=10&offset=${offset}`;
export const resources = {
  workspaces: (offset: number, signal?: AbortSignal) => api.request<PaginatedResponse<Workspace>>(`/workspaces${page(offset)}`, { signal }),
  workspace: (workspaceId: string, signal?: AbortSignal) => api.request<Workspace>(`/workspaces/${id(workspaceId)}`, { signal }),
  createWorkspace: (name: string) => api.request<Workspace>('/workspaces', { method: 'POST', body: { name } }),
  renameWorkspace: (workspaceId: string, name: string, signal: AbortSignal) =>
    api.request<Workspace>(`/workspaces/${id(workspaceId)}`, { method: 'PATCH', body: { name }, signal }),
  deleteWorkspace: (workspaceId: string, signal: AbortSignal) =>
    api.request<void>(`/workspaces/${id(workspaceId)}`, { method: 'DELETE', signal }),
  branches: (workspaceId: string, offset: number, signal?: AbortSignal) => api.request<PaginatedResponse<Branch>>(`/workspaces/${id(workspaceId)}/branches${page(offset)}`, { signal }),
  branch: (branchId: string, signal?: AbortSignal) => api.request<Branch>(`/branches/${id(branchId)}`, { signal }),
  createBranch: (workspaceId: string, name: string) => api.request<Branch>(`/workspaces/${id(workspaceId)}/branches`, { method: 'POST', body: { name } }),
  updateBranch: (branchId: string, body: { name: string } | { status: Branch['status'] }, signal: AbortSignal) =>
    api.request<Branch>(`/branches/${id(branchId)}`, { method: 'PATCH', body, signal }),
  deleteBranch: (branchId: string, signal: AbortSignal) =>
    api.request<void>(`/branches/${id(branchId)}`, { method: 'DELETE', signal }),
  changes: (branchId: string, offset: number, signal?: AbortSignal) => api.request<PaginatedResponse<Change>>(`/branches/${id(branchId)}/changes${page(offset)}`, { signal }),
  submitDiff: (branchId: string, rawDiff: string, signal?: AbortSignal) => api.request<Change>(`/branches/${id(branchId)}/changes`, { method: 'POST', body: { raw_diff: rawDiff }, signal }),
  change: (changeId: string, signal?: AbortSignal) => api.request<Change>(`/changes/${id(changeId)}`, { signal }),
  deleteChange: (changeId: string, signal: AbortSignal) => api.request<void>(`/changes/${id(changeId)}`, { method: 'DELETE', signal }),
  replaceDiff: (changeId: string, rawDiff: string, signal: AbortSignal) => api.request<Change>(`/changes/${id(changeId)}`, { method: 'PATCH', body: { raw_diff: rawDiff }, signal }),
  retryAnalysis: (changeId: string, signal: AbortSignal) => api.request<Change>(`/changes/${id(changeId)}/analysis`, { method: 'POST', signal }),
  generateCommit: (changeId: string, signal: AbortSignal) => api.request<Commit>(commitPath(changeId), { method: 'POST', signal }),
  editCommit: (changeId: string, body: CommitEdit, signal: AbortSignal) => api.request<Commit>(commitPath(changeId), { method: 'PATCH', body, signal }),
  generatePullRequest: (branchId: string, signal: AbortSignal) => api.request<PullRequest>(pullRequestPath(branchId), { method: 'POST', signal }),
  editPullRequest: (branchId: string, body: PullRequestEdit, signal: AbortSignal) => api.request<PullRequest>(pullRequestPath(branchId), { method: 'PATCH', body, signal }),
  pullRequest: async (branchId: string, signal: AbortSignal) => {
    try {
      return await api.request<PullRequest>(pullRequestPath(branchId), { signal });
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },
};

export async function loadAll<T>(load: (offset: number) => Promise<PaginatedResponse<T>>, signal: AbortSignal) {
  const result: T[] = [];
  while (true) {
    signal.throwIfAborted();
    const page = await load(result.length);
    if (page.offset !== result.length || (!page.items.length && result.length < page.total)) {
      throw new Error('Список изменился. Обновите страницу.');
    }
    result.push(...page.items);
    if (result.length >= page.total) return result;
  }
}
