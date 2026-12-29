import { describe, expect, it } from "vitest";
import {
  draftSortKey,
  isDraftSortDirection,
  latestDraft,
  sortDrafts,
} from "src/model/draft-sort";
import type { Draft } from "src/model/types";

function makeDraft(
  vaultPath: string,
  draftTitle: string | null = null
): Draft {
  return {
    format: "single",
    title: "Project",
    titleInFrontmatter: true,
    draftTitle,
    vaultPath,
    workflow: null,
  };
}

function keys(drafts: Draft[]): string[] {
  return drafts.map((d) => draftSortKey(d));
}

describe("isDraftSortDirection", () => {
  it("accepts the supported directions", () => {
    expect(isDraftSortDirection("asc")).toBe(true);
    expect(isDraftSortDirection("desc")).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isDraftSortDirection("ascending")).toBe(false);
    expect(isDraftSortDirection(null)).toBe(false);
    expect(isDraftSortDirection(undefined)).toBe(false);
    expect(isDraftSortDirection(1)).toBe(false);
  });
});

describe("draftSortKey", () => {
  it("uses draftTitle when present", () => {
    expect(draftSortKey(makeDraft("a/b/Index.md", "2023-05-01"))).toBe(
      "2023-05-01"
    );
  });

  it("falls back to the full vault path shown by the UI", () => {
    expect(draftSortKey(makeDraft("projects/My Book/Index.md"))).toBe(
      "projects/My Book/Index.md"
    );
    expect(draftSortKey(makeDraft("projects/2023-05-01.md"))).toBe(
      "projects/2023-05-01.md"
    );
  });
});

describe("sortDrafts", () => {
  it("sorts by draftTitle ascending by default", () => {
    const drafts = [
      makeDraft("p/c.md", "2023-05-03"),
      makeDraft("p/a.md", "2023-05-01"),
      makeDraft("p/b.md", "2023-05-02"),
    ];
    expect(keys(sortDrafts(drafts))).toEqual([
      "2023-05-01",
      "2023-05-02",
      "2023-05-03",
    ]);
  });

  it("sorts descending when asked", () => {
    const drafts = [
      makeDraft("p/a.md", "2023-05-01"),
      makeDraft("p/c.md", "2023-05-03"),
      makeDraft("p/b.md", "2023-05-02"),
    ];
    expect(keys(sortDrafts(drafts, "desc"))).toEqual([
      "2023-05-03",
      "2023-05-02",
      "2023-05-01",
    ]);
  });

  it("orders embedded numbers numerically", () => {
    const drafts = [
      makeDraft("p/10.md", "draft 10"),
      makeDraft("p/2.md", "draft 2"),
      makeDraft("p/1.md", "draft 1"),
    ];
    expect(keys(sortDrafts(drafts))).toEqual([
      "draft 1",
      "draft 2",
      "draft 10",
    ]);
  });

  it("sorts case-insensitively", () => {
    const drafts = [
      makeDraft("p/c.md", "beta"),
      makeDraft("p/a.md", "Alpha"),
    ];
    expect(keys(sortDrafts(drafts))).toEqual(["Alpha", "beta"]);
  });

  it("falls back to vault path when a draft has no title", () => {
    const drafts = [
      makeDraft("p/zeta.md"),
      makeDraft("p/2020-01-01.md"),
      makeDraft("p/alpha.md"),
    ];
    expect(keys(sortDrafts(drafts))).toEqual([
      "p/2020-01-01.md",
      "p/alpha.md",
      "p/zeta.md",
    ]);
  });

  it("breaks ties deterministically by vault path", () => {
    const drafts = [makeDraft("p/b.md", "same"), makeDraft("p/a.md", "same")];
    expect(keys(sortDrafts(drafts))).toEqual(["same", "same"]);
    expect(sortDrafts(drafts).map((d) => d.vaultPath)).toEqual([
      "p/a.md",
      "p/b.md",
    ]);
  });

  it("keeps the vault path tie-break ascending in descending order", () => {
    const drafts = [makeDraft("p/b.md", "same"), makeDraft("p/a.md", "same")];
    expect(sortDrafts(drafts, "desc").map((d) => d.vaultPath)).toEqual([
      "p/a.md",
      "p/b.md",
    ]);
  });

  it("does not mutate the input array", () => {
    const drafts = [makeDraft("p/b.md", "b"), makeDraft("p/a.md", "a")];
    const snapshot = [...drafts];
    sortDrafts(drafts);
    expect(drafts).toEqual(snapshot);
  });
});

describe("latestDraft", () => {
  it("returns the draft with the greatest name", () => {
    const drafts = [
      makeDraft("p/a.md", "2023-05-01"),
      makeDraft("p/c.md", "2023-05-03"),
      makeDraft("p/b.md", "2023-05-02"),
    ];
    expect(latestDraft(drafts)?.draftTitle).toBe("2023-05-03");
  });

  it("uses the same ordering as sortDrafts", () => {
    const drafts = [
      makeDraft("p/10.md", "draft 10"),
      makeDraft("p/2.md", "draft 2"),
      makeDraft("p/1.md", "draft 1"),
    ];
    expect(latestDraft(drafts)?.draftTitle).toBe("draft 10");
  });

  it("returns undefined for an empty list", () => {
    expect(latestDraft([])).toBeUndefined();
  });
});
