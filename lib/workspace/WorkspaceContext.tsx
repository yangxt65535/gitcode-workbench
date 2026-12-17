"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { applyOrgCommit, applyRepoCommit } from "./commitState";
import { rememberOrg, rememberRepo } from "./inputHistory";
import { readWorkspace, writeWorkspace } from "./storage";

type WorkspaceContextValue = {
  org: string;
  repo: string;
  /**
   * True only after the user clicks 确认 on org+repo in this SPA session.
   * Restoring localStorage must not auto-fetch Issue/PR lists.
   */
  repoConfirmed: boolean;
  /**
   * Increments on every commitOrg/commitRepo click, including no-op value
   * confirms, so Issue/PR lists can reload.
   */
  confirmEpoch: number;
  commitRepo: (next: { org: string; repo: string }) => void;
  /** Update org only; keep existing repo so other modules are undisturbed. */
  commitOrg: (org: string) => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [org, setOrgState] = useState("");
  const [repo, setRepoState] = useState("");
  const [repoConfirmed, setRepoConfirmed] = useState(false);
  const [confirmEpoch, setConfirmEpoch] = useState(0);
  const stateRef = useRef({ org, repo, repoConfirmed, confirmEpoch });
  stateRef.current = { org, repo, repoConfirmed, confirmEpoch };

  useEffect(() => {
    const stored = readWorkspace();
    setOrgState(stored.org);
    setRepoState(stored.repo);
  }, []);

  const commitRepo = useCallback((next: { org: string; repo: string }) => {
    const committed = applyRepoCommit(stateRef.current, next);
    writeWorkspace({ org: committed.org, repo: committed.repo });
    rememberOrg(committed.org);
    rememberRepo(committed.repo);
    setOrgState(committed.org);
    setRepoState(committed.repo);
    setRepoConfirmed(committed.repoConfirmed);
    setConfirmEpoch(committed.confirmEpoch);
  }, []);

  const commitOrg = useCallback((nextOrg: string) => {
    const committed = applyOrgCommit(stateRef.current, nextOrg);
    writeWorkspace({ org: committed.org, repo: committed.repo });
    rememberOrg(committed.org);
    setOrgState(committed.org);
    setConfirmEpoch(committed.confirmEpoch);
  }, []);

  const value = useMemo(
    () => ({
      org,
      repo,
      repoConfirmed,
      confirmEpoch,
      commitRepo,
      commitOrg,
    }),
    [org, repo, repoConfirmed, confirmEpoch, commitRepo, commitOrg],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within WorkspaceProvider");
  }
  return ctx;
}
