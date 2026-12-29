import { beforeEach, describe, expect, it } from "vitest";
import { get } from "svelte/store";

import { drafts, selectedDraftVaultPath } from "src/model/stores";
import type { MultipleSceneDraft } from "src/model/types";
import {
  ignoreAll,
  ignoreScene,
} from "src/view/explorer/scene-menu-items";

function makeDraft(
  overrides: Partial<MultipleSceneDraft> = {}
): MultipleSceneDraft {
  return {
    format: "scenes",
    title: "Book",
    titleInFrontmatter: true,
    draftTitle: null,
    vaultPath: "Books/Book/Index.md",
    workflow: null,
    sceneFolder: "Scenes",
    scenes: [],
    ignoredFiles: null,
    unknownFiles: [],
    sceneTemplate: null,
    plotTemplate: null,
    characterTemplate: null,
    plots: [],
    characters: [],
    sceneDisplayName: "Scenes",
    plotsDisplayName: "Subplots",
    charactersDisplayName: "Characters",
    noteGroups: [],
    timeframeTagName: "timeframe",
    timeFormat: "datetime",
    kanbanColumns: "Planned Draft Reviewed",
    kanbanShowUnassigned: false,
    kanbanSaveWordCounts: true,
    kanbanEnabled: true,
    kanbanIncludePlots: false,
    kanbanOutputPath: "Build/$1_kanban.base",
    timelineEnabled: true,
    timelineOutputPath: "Build/$1_timeline.md",
    plotGridEnabled: true,
    plotGridOutputPath: "Base/$1_plotgrid.base",
    plotGridPlotsDir: "Subplots",
    plotGridCharactersDir: "Characters",
    autocompileMinutes: null,
    ...overrides,
  };
}

function selectDraft(draft: MultipleSceneDraft) {
  drafts.set([draft]);
  selectedDraftVaultPath.set(draft.vaultPath);
}

describe("scene-menu-items", () => {
  beforeEach(() => {
    drafts.set([]);
    selectedDraftVaultPath.set(null);
  });

  it("ignoreScene appends to ignoredFiles when it is null", () => {
    selectDraft(
      makeDraft({
        scenes: [
          { title: "Keep", indent: 0 },
          { title: "Discard", indent: 0 },
        ],
        ignoredFiles: null,
        unknownFiles: ["Discard", "Other"],
      })
    );

    ignoreScene("Discard");

    const updated = get(drafts)[0] as MultipleSceneDraft;
    expect(updated.scenes).toEqual([{ title: "Keep", indent: 0 }]);
    expect(updated.ignoredFiles).toEqual(["Discard"]);
    expect(updated.unknownFiles).toEqual(["Other"]);
  });

  it("ignoreAll appends unknownFiles when ignoredFiles is null", () => {
    selectDraft(
      makeDraft({
        ignoredFiles: null,
        unknownFiles: ["New", "Other"],
      })
    );

    ignoreAll();

    const updated = get(drafts)[0] as MultipleSceneDraft;
    expect(updated.ignoredFiles).toEqual(["New", "Other"]);
    expect(updated.unknownFiles).toEqual([]);
  });
});
