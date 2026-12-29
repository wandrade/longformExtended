import { beforeEach, describe, expect, it } from "vitest";
import { get } from "svelte/store";
import { TFile, type App, type TAbstractFile } from "obsidian";

import { StoreVaultSync } from "../../src/model/store-vault-sync";
import { drafts as draftsStore, pluginSettings } from "../../src/model/stores";
import { DEFAULT_SETTINGS, type MultipleSceneDraft } from "../../src/model/types";

function makeDraft(
  overrides: Partial<MultipleSceneDraft> = {}
): MultipleSceneDraft {
  return {
    format: "scenes",
    title: "Book",
    titleInFrontmatter: true,
    draftTitle: null,
    vaultPath: "Books/My/Book.md",
    workflow: null,
    sceneFolder: "Scenes",
    scenes: [],
    ignoredFiles: [],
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
    kanbanIncludePlots: true,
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

function makeSync(): StoreVaultSync {
  const app = {
    vault: {
      getMarkdownFiles: (): TFile[] => [],
      getAbstractFileByPath: (_path: string): TAbstractFile | null => null,
    },
    metadataCache: {
      getFileCache: (_file: TFile): null => null,
    },
  } as unknown as App;
  return new StoreVaultSync(app);
}

beforeEach(() => {
  draftsStore.set([]);
  pluginSettings.set({ ...DEFAULT_SETTINGS });
});

describe("StoreVaultSync lifecycle", () => {
  it("can be destroyed before initialization and more than once", async () => {
    const sync = makeSync();

    expect(() => sync.destroy()).not.toThrow();
    expect(() => sync.destroy()).not.toThrow();

    await sync.initialize();

    expect(() => sync.destroy()).not.toThrow();
    expect(() => sync.destroy()).not.toThrow();
  });
});

describe("StoreVaultSync file guards", () => {
  it("ignores folders passed to file handlers", async () => {
    const sync = makeSync();
    await sync.initialize();
    const draft = makeDraft();
    draftsStore.set([draft]);

    const folder = { path: "Books/My" } as TAbstractFile;
    await sync.fileCreated(folder);
    await sync.fileDeleted(folder);
    await sync.fileRenamed(folder, draft.vaultPath);

    expect(get(draftsStore)).toEqual([draft]);
  });

  it("does not match a parentless file to a root scene folder", async () => {
    const sync = makeSync();
    await sync.initialize();
    const draft = makeDraft({
      vaultPath: "Book.md",
      sceneFolder: "/",
      scenes: [{ title: "Existing", indent: 0 }],
    });
    draftsStore.set([draft]);

    const file = Object.assign(new TFile(), {
      path: "Scene.md",
      basename: "Scene",
    });
    await sync.fileCreated(file);

    expect(get(draftsStore)[0]).toMatchObject({
      unknownFiles: [],
      scenes: [{ title: "Existing", indent: 0 }],
    });
  });
});
