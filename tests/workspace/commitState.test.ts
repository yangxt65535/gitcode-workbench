import { describe, expect, it } from "vitest";
import { applyOrgCommit, applyRepoCommit } from "@/lib/workspace/commitState";

describe("applyRepoCommit", () => {
  it("increments confirmEpoch even when org and repo are unchanged", () => {
    const current = {
      org: "openFuyao",
      repo: "e2e-auto-test",
      repoConfirmed: true,
      confirmEpoch: 3,
    };

    const next = applyRepoCommit(current, {
      org: "openFuyao",
      repo: "e2e-auto-test",
    });

    expect(next).toEqual({
      org: "openFuyao",
      repo: "e2e-auto-test",
      repoConfirmed: true,
      confirmEpoch: 4,
    });
  });

  it("trims values, marks confirmed, and bumps epoch on first confirm", () => {
    const current = {
      org: "",
      repo: "",
      repoConfirmed: false,
      confirmEpoch: 0,
    };

    expect(applyRepoCommit(current, { org: " acme ", repo: " api " })).toEqual({
      org: "acme",
      repo: "api",
      repoConfirmed: true,
      confirmEpoch: 1,
    });
  });
});

describe("applyOrgCommit", () => {
  it("increments confirmEpoch even when org is unchanged", () => {
    const current = {
      org: "openFuyao",
      repo: "kept-repo",
      repoConfirmed: false,
      confirmEpoch: 1,
    };

    expect(applyOrgCommit(current, "openFuyao")).toEqual({
      org: "openFuyao",
      repo: "kept-repo",
      repoConfirmed: false,
      confirmEpoch: 2,
    });
  });
});
