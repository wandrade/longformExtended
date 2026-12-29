import { beforeEach, describe, expect, it } from "vitest";
import { get } from "svelte/store";

import {
  drafts,
  draftsSortDirection,
  pluginSettings,
  projects,
  selectedDraftVaultPath,
  selectedProjectHasMultipleDrafts,
} from "../../src/model/stores";
import { DEFAULT_SETTINGS, type Draft } from "../../src/model/types";

function makeDraft(
  title: string,
  vaultPath: string,
  draftTitle: string | null = null
): Draft {
  return {
    format: "single",
    title,
    titleInFrontmatter: true,
    draftTitle,
    vaultPath,
    workflow: null,
  };
}

function draftPaths(draftsForProject: Draft[]): string[] {
  return draftsForProject.map((d) => d.vaultPath);
}

beforeEach(() => {
  drafts.set([]);
  draftsSortDirection.set("asc");
  selectedDraftVaultPath.set(null);
});

describe("projects", () => {
  it("keeps projects ordered by title and sorts drafts by name", () => {
    drafts.set([
      makeDraft("Zeta", "p/zeta.md"),
      makeDraft("Alpha", "z/2023-03.md", "2023-03"),
      makeDraft("Alpha", "a/2023-01.md", "2023-01"),
      makeDraft("Alpha", "m/2023-02.md", "2023-02"),
    ]);

    const grouped = get(projects);

    expect(Object.keys(grouped)).toEqual(["Alpha", "Zeta"]);
    expect(draftPaths(grouped["Alpha"])).toEqual([
      "a/2023-01.md",
      "m/2023-02.md",
      "z/2023-03.md",
    ]);
  });

  it("sorts drafts descending when the sort direction changes", () => {
    drafts.set([
      makeDraft("Alpha", "a/2023-01.md", "2023-01"),
      makeDraft("Alpha", "m/2023-02.md", "2023-02"),
      makeDraft("Alpha", "z/2023-03.md", "2023-03"),
    ]);

    draftsSortDirection.set("desc");

    expect(draftPaths(get(projects)["Alpha"])).toEqual([
      "z/2023-03.md",
      "m/2023-02.md",
      "a/2023-01.md",
    ]);
  });

  it("falls back to the vault path when a draft has no draftTitle", () => {
    drafts.set([
      makeDraft("Alpha", "p/zeta.md"),
      makeDraft("Alpha", "p/2020-01-01.md"),
      makeDraft("Alpha", "p/alpha.md"),
    ]);

    expect(draftPaths(get(projects)["Alpha"])).toEqual([
      "p/2020-01-01.md",
      "p/alpha.md",
      "p/zeta.md",
    ]);
  });

  it("recomputes when the draft list changes", () => {
    drafts.set([makeDraft("Alpha", "p/b.md", "b")]);
    expect(draftPaths(get(projects)["Alpha"])).toEqual(["p/b.md"]);

    drafts.set([
      makeDraft("Alpha", "p/b.md", "b"),
      makeDraft("Alpha", "p/a.md", "a"),
    ]);
    expect(draftPaths(get(projects)["Alpha"])).toEqual(["p/a.md", "p/b.md"]);
  });
});

describe("pluginSettings", () => {
  it("starts with complete defaults instead of null", () => {
    const settings = get(pluginSettings);

    expect(settings).not.toBeNull();
    expect(settings).toMatchObject({
      version: DEFAULT_SETTINGS.version,
      sessionGoal: DEFAULT_SETTINGS.sessionGoal,
      writeProperty: DEFAULT_SETTINGS.writeProperty,
      projects: {},
    });
  });
});

describe("selectedProjectHasMultipleDrafts", () => {
  it("is a boolean false without a project and true for a multi-draft project", () => {
    expect(get(selectedProjectHasMultipleDrafts)).toBe(false);

    drafts.set([
      makeDraft("Alpha", "p/a.md", "a"),
      makeDraft("Alpha", "p/b.md", "b"),
    ]);
    selectedDraftVaultPath.set("p/a.md");

    expect(get(selectedProjectHasMultipleDrafts)).toBe(true);
  });
});
