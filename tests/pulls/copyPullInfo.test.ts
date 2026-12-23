import { describe, expect, it } from "vitest";
import {
  formatPullInfo,
  relatedIssueWebUrls,
  type CopyPullInfoInput,
} from "@/lib/pulls/copyPullInfo";
import type { RelatedIssueLink } from "@/lib/gitcode/fetchPullRelatedIssues";
import type { Pull } from "@/lib/pulls/types";

function sampleInput(
  partial: Partial<CopyPullInfoInput> = {},
): CopyPullInfoInput {
  return {
    org: "openFuyao",
    repo: "InferNex",
    title: "feat: add copy button",
    author: "alice",
    baseRef: "master",
    number: 323,
    relatedIssueUrls: ["https://gitcode.com/openFuyao/InferNex/issues/12"],
    reviewers: ["bob", "carol"],
    ...partial,
  };
}

describe("formatPullInfo", () => {
  it("fills the template from selected PR fields", () => {
    expect(formatPullInfo(sampleInput())).toBe(
      [
        "【代码仓】openFuyao/InferNex",
        "【PR名称】feat: add copy button",
        "【作者】alice",
        "【目标分支】master",
        "【PR链接】https://gitcode.com/openFuyao/InferNex/pull/323",
        "【关联issue】： https://gitcode.com/openFuyao/InferNex/issues/12",
        "【检视人】bob, carol",
      ].join("\n"),
    );
  });

  it("uses /pull/{number} even when html_url would differ", () => {
    const text = formatPullInfo(sampleInput({ number: 4 }));
    expect(text).toContain(
      "【PR链接】https://gitcode.com/openFuyao/InferNex/pull/4",
    );
    expect(text).not.toContain("/pulls/");
  });

  it("leaves 关联issue empty after the colon when none", () => {
    const text = formatPullInfo(sampleInput({ relatedIssueUrls: [] }));
    expect(text).toContain("【关联issue】：");
    expect(text).not.toMatch(/【关联issue】： .+/);
  });

  it("leaves 检视人 as label only when none", () => {
    const text = formatPullInfo(sampleInput({ reviewers: [] }));
    expect(text.split("\n").at(-1)).toBe("【检视人】");
  });

  it("joins multiple related issue URLs with a space", () => {
    const text = formatPullInfo(
      sampleInput({
        relatedIssueUrls: [
          "https://gitcode.com/openFuyao/InferNex/issues/1",
          "https://gitcode.com/openFuyao/other/issues/9",
        ],
      }),
    );
    expect(text).toContain(
      "【关联issue】： https://gitcode.com/openFuyao/InferNex/issues/1 https://gitcode.com/openFuyao/other/issues/9",
    );
  });
});

describe("relatedIssueWebUrls", () => {
  const pull = {
    body: "Fixes https://gitcode.com/openFuyao/InferNex/issues/8 and more",
  } as Pick<Pull, "body">;

  it("builds web URLs from related-issue links", () => {
    const links: RelatedIssueLink[] = [
      { number: 3, repo: "InferNex" },
      { number: 4, repo: "other" },
    ];
    expect(relatedIssueWebUrls("openFuyao", "InferNex", links, pull.body)).toEqual(
      [
        "https://gitcode.com/openFuyao/InferNex/issues/3",
        "https://gitcode.com/openFuyao/other/issues/4",
        "https://gitcode.com/openFuyao/InferNex/issues/8",
      ],
    );
  });

  it("falls back to current repo when link.repo is missing", () => {
    expect(
      relatedIssueWebUrls("openFuyao", "InferNex", [{ number: 7 }]),
    ).toEqual(["https://gitcode.com/openFuyao/InferNex/issues/7"]);
  });

  it("dedupes API links and body URLs", () => {
    const links: RelatedIssueLink[] = [{ number: 8, repo: "InferNex" }];
    expect(
      relatedIssueWebUrls("openFuyao", "InferNex", links, pull.body),
    ).toEqual(["https://gitcode.com/openFuyao/InferNex/issues/8"]);
  });

  it("returns empty when nothing is linked", () => {
    expect(relatedIssueWebUrls("o", "r", [], "")).toEqual([]);
  });
});
