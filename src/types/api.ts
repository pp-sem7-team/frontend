export type UUID = string;
export type ISODateTime = string;

export interface User {
  id: UUID;
  email: string;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface Workspace {
  id: UUID;
  name: string;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export type BranchStatus = 'active' | 'closed';

export interface Branch {
  id: UUID;
  workspace_id: UUID;
  name: string;
  status: BranchStatus;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface PaginatedResponse<T> {
  items: T[];
  limit: number;
  offset: number;
  total: number;
}
export type GenerationStatus = 'pending' | 'done' | 'failed';

export const commitTypes = ['feat', 'fix', 'refactor', 'perf', 'docs', 'test', 'style', 'chore'] as const;
export type CommitType = typeof commitTypes[number];

export interface CommitEdit {
  type: CommitType;
  scope: string | null;
  message: string;
}

export interface PullRequestEdit {
  title: string;
  description: string;
}

export interface Commit {
  id: UUID;
  type: CommitType | null;
  scope: string | null;
  message: string | null;
  is_edited_by_user: boolean;
  status: GenerationStatus;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface AnalysisResult {
  id: UUID;
  structured_changes: unknown | null;
  status: GenerationStatus;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface Change {
  id: UUID;
  branch_id: UUID;
  sequence_number: number;
  analysis: AnalysisResult;
  commit: Commit | null;
  created_at: ISODateTime;
}

export interface PullRequestWarning {
  code: string;
  message: string;
}

export interface PullRequest {
  id: UUID;
  branch_id: UUID;
  title: string | null;
  description: string | null;
  is_edited_by_user: boolean;
  status: GenerationStatus;
  created_at: ISODateTime;
  updated_at: ISODateTime;
  warning: PullRequestWarning | null;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
}

export interface Credentials {
  email: string;
  password: string;
}
