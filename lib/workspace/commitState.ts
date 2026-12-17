export type WorkspaceCommitState = {
  org: string;
  repo: string;
  repoConfirmed: boolean;
  confirmEpoch: number;
};

/** Every confirm bumps confirmEpoch so lists reload even if org/repo are unchanged. */
export function applyRepoCommit(
  current: WorkspaceCommitState,
  next: { org: string; repo: string },
): WorkspaceCommitState {
  return {
    org: next.org.trim(),
    repo: next.repo.trim(),
    repoConfirmed: true,
    confirmEpoch: current.confirmEpoch + 1,
  };
}

/** Org-only confirm (Dashboard); keeps repo and repoConfirmed. */
export function applyOrgCommit(
  current: WorkspaceCommitState,
  nextOrg: string,
): WorkspaceCommitState {
  return {
    ...current,
    org: nextOrg.trim(),
    confirmEpoch: current.confirmEpoch + 1,
  };
}
