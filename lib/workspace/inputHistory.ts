const ORG_HISTORY_KEY = "gitcode.workbench.orgHistory";
const REPO_HISTORY_KEY = "gitcode.workbench.repoHistory";
export const HISTORY_MAX = 10;

export function rememberValue(
  history: string[],
  value: string,
  max = HISTORY_MAX,
): string[] {
  const trimmed = value.trim();
  if (!trimmed) return history;
  return [trimmed, ...history.filter((item) => item !== trimmed)].slice(0, max);
}

export function filterHistory(history: string[], query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return history;
  return history.filter((item) => item.toLowerCase().includes(q));
}

/** Focus shows the full recents list; typing then filters. */
export function visibleHistory(
  history: string[],
  query: string,
  filterActive: boolean,
): string[] {
  return filterActive ? filterHistory(history, query) : history;
}

function readList(key: string): string[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(key);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function writeList(key: string, items: string[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

export function readOrgHistory(): string[] {
  return readList(ORG_HISTORY_KEY);
}

export function readRepoHistory(): string[] {
  return readList(REPO_HISTORY_KEY);
}

export function rememberOrg(value: string): string[] {
  const next = rememberValue(readOrgHistory(), value);
  writeList(ORG_HISTORY_KEY, next);
  return next;
}

export function rememberRepo(value: string): string[] {
  const next = rememberValue(readRepoHistory(), value);
  writeList(REPO_HISTORY_KEY, next);
  return next;
}
