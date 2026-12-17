/** Issue/PR lists fetch only after the user confirms org+repo in this session. */
export function isConfirmedRepoListReady(input: {
  org: string;
  repo: string;
  repoConfirmed: boolean;
}): boolean {
  return (
    input.repoConfirmed &&
    input.org.trim() !== "" &&
    input.repo.trim() !== ""
  );
}

/** Prefill the repo input only after this-session confirmation. */
export function repoDraftFromWorkspace(
  storedRepo: string,
  retainStoredRepo: boolean,
): string {
  return retainStoredRepo ? storedRepo : "";
}

/**
 * Issue/PR progressive-stream queryKey. Includes confirmEpoch so clicking
 * 确认 reloads even when org/repo are unchanged.
 */
export function confirmedRepoListQueryKey(input: {
  org: string;
  repo: string;
  repoConfirmed: boolean;
  confirmEpoch: number;
  extra: unknown;
}): string | null {
  if (!isConfirmedRepoListReady(input)) return null;
  return JSON.stringify([
    `${input.org.trim()}\0${input.repo.trim()}`,
    input.extra,
    input.confirmEpoch,
  ]);
}
