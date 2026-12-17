import { afterEach, describe, expect, it } from "vitest";
import {
  filterHistory,
  rememberOrg,
  rememberRepo,
  rememberValue,
  readOrgHistory,
  readRepoHistory,
  visibleHistory,
} from "@/lib/workspace/inputHistory";

describe("rememberValue", () => {
  it("prepends, dedupes, and caps recent values", () => {
    expect(rememberValue(["b", "c"], " a ")).toEqual(["a", "b", "c"]);
    expect(rememberValue(["a", "b"], "b")).toEqual(["b", "a"]);
    expect(rememberValue(["1", "2", "3"], "4", 3)).toEqual(["4", "1", "2"]);
  });

  it("ignores empty values", () => {
    expect(rememberValue(["a"], "  ")).toEqual(["a"]);
  });
});

describe("filterHistory", () => {
  it("returns all items when the query is empty", () => {
    expect(filterHistory(["acme", "openFuyao"], "")).toEqual([
      "acme",
      "openFuyao",
    ]);
  });

  it("filters case-insensitively by substring", () => {
    expect(filterHistory(["openFuyao", "acme", "OpenLab"], "open")).toEqual([
      "openFuyao",
      "OpenLab",
    ]);
  });
});

describe("visibleHistory", () => {
  it("shows the full list until the user types, even if the field already has a value", () => {
    expect(
      visibleHistory(["openFuyao", "acme"], "openFuyao", false),
    ).toEqual(["openFuyao", "acme"]);
  });

  it("filters only after the user types", () => {
    expect(visibleHistory(["openFuyao", "acme"], "ac", true)).toEqual(["acme"]);
  });
});

describe("org/repo history storage", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("persists org and repo history independently", () => {
    expect(rememberOrg("openFuyao")).toEqual(["openFuyao"]);
    expect(rememberOrg("acme")).toEqual(["acme", "openFuyao"]);
    expect(rememberRepo("e2e-auto-test")).toEqual(["e2e-auto-test"]);
    expect(readOrgHistory()).toEqual(["acme", "openFuyao"]);
    expect(readRepoHistory()).toEqual(["e2e-auto-test"]);
  });

  it("does not record an empty dashboard repo filter", () => {
    expect(rememberRepo("")).toEqual([]);
    expect(readRepoHistory()).toEqual([]);
  });
});
