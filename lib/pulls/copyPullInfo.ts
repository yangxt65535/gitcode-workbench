import { buildIssueUrl } from "@/lib/issues/detailNav";
import type { RelatedIssueLink } from "@/lib/gitcode/fetchPullRelatedIssues";

export type CopyPullInfoInput = {
  org: string;
  repo: string;
  title: string;
  author: string;
  baseRef: string;
  number: number;
  relatedIssueUrls?: string[];
  reviewers?: string[];
};

const ISSUE_WEB_URL_RE =
  /https?:\/\/gitcode\.com\/([^/\s]+)\/([^/\s]+)\/issues\/(\d+)/gi;

export function buildCopyPullUrl(
  org: string,
  repo: string,
  number: number,
): string {
  return `https://gitcode.com/${org}/${repo}/pull/${number}`;
}

export function formatPullInfo(input: CopyPullInfoInput): string {
  const org = input.org.trim();
  const repo = input.repo.trim();
  const related = (input.relatedIssueUrls ?? []).map((u) => u.trim()).filter(Boolean);
  const reviewers = (input.reviewers ?? []).map((r) => r.trim()).filter(Boolean);

  const relatedLine =
    related.length > 0 ? `【关联issue】： ${related.join(" ")}` : "【关联issue】：";
  const reviewerLine =
    reviewers.length > 0 ? `【检视人】${reviewers.join(", ")}` : "【检视人】";

  return [
    `【代码仓】${org}/${repo}`,
    `【PR名称】${input.title}`,
    `【作者】${input.author}`,
    `【目标分支】${input.baseRef}`,
    `【PR链接】${buildCopyPullUrl(org, repo, input.number)}`,
    relatedLine,
    reviewerLine,
  ].join("\n");
}

export function relatedIssueWebUrls(
  org: string,
  repo: string,
  links: RelatedIssueLink[],
  body?: string,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  function add(url: string) {
    if (!url || seen.has(url)) return;
    seen.add(url);
    out.push(url);
  }

  for (const link of links) {
    const issueRepo = (link.repo?.trim() || repo).trim();
    if (!issueRepo || link.number < 1) continue;
    add(buildIssueUrl(org, issueRepo, link.number));
  }

  if (body) {
    const re = new RegExp(ISSUE_WEB_URL_RE.source, ISSUE_WEB_URL_RE.flags);
    for (const match of body.matchAll(re)) {
      add(match[0]);
    }
  }

  return out;
}
