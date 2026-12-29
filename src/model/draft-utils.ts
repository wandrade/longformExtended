import { TFile, type App, type Vault } from "obsidian";
import { get, type Writable } from "svelte/store";

import {
  DEFAULT_CHARACTERS_DISPLAY_NAME,
  DEFAULT_PLOTS_DISPLAY_NAME,
  DEFAULT_SCENE_DISPLAY_NAME,
  DEFAULT_TIMEFRAME_TAG_NAME,
  defaultNoteGroupFolder,
  type Draft,
  type IndentedScene,
  type MultipleSceneDraft,
} from "./types";
import { scenePath } from "src/model/scene-navigation";
import { applyDefaultKanbanStatus } from "./kanban-status";
import { createNoteWithPotentialTemplate } from "./note-utils";
import { pluginSettings } from "./stores";

export function draftTitle(draft: Draft): string {
  return draft.draftTitle ?? draft.vaultPath;
}

/**
 * Picks the draft that should be selected when the saved vault path no longer
 * exists. This happens when a project folder is moved or renamed (or when a
 * fresh install has no saved selection), and leaving the selection unresolved
 * makes the explorer render an empty shell until the user switches projects.
 *
 * Resolution order:
 * 1. an exact path match;
 * 2. the same filename (preferring the same parent folder when duplicated);
 * 3. a draft whose title matches the old filename or folder;
 * 4. the first draft by title.
 *
 * Returns `null` only when there are no drafts.
 */
export function draftForStoredPath(
  storedPath: string | null,
  drafts: Draft[]
): Draft | null {
  if (drafts.length === 0) {
    return null;
  }

  if (storedPath) {
    const exact = drafts.find((draft) => draft.vaultPath === storedPath);
    if (exact) {
      return exact;
    }

    const storedParts = storedPath.split("/");
    const fileName = storedParts[storedParts.length - 1];
    const folderName =
      storedParts.length > 1 ? storedParts[storedParts.length - 2] : null;

    const sameFile = drafts.filter((draft) => {
      const pathParts = draft.vaultPath.split("/");
      return pathParts[pathParts.length - 1] === fileName;
    });
    if (sameFile.length === 1) {
      return sameFile[0];
    }
    if (sameFile.length > 1) {
      return (
        sameFile.find((draft) => {
          const pathParts = draft.vaultPath.split("/");
          return pathParts[pathParts.length - 2] === folderName;
        }) ?? sameFile[0]
      );
    }

    const storedTitle = fileName.replace(/\.md$/i, "");
    const sameTitle = drafts.find(
      (draft) => draft.title === storedTitle || draft.title === folderName
    );
    if (sameTitle) {
      return sameTitle;
    }
  }

  return [...drafts].sort((left, right) => {
    const byTitle = left.title.localeCompare(right.title);
    return byTitle !== 0
      ? byTitle
      : left.vaultPath.localeCompare(right.vaultPath);
  })[0];
}

type SceneInsertionLocation = {
  at: "before" | "after" | "end";
  relativeTo: number | null;
};

/**
 * Adds the timeframe property, empty, so the scene can be dated later. A
 * template that already sets the property is left alone.
 */
export async function applyDefaultTimeframe(
  app: App,
  file: TFile,
  draft: MultipleSceneDraft
): Promise<void> {
  if (!draft.timelineEnabled) {
    return;
  }

  const tag =
    (draft.timeframeTagName || DEFAULT_TIMEFRAME_TAG_NAME).trim() ||
    DEFAULT_TIMEFRAME_TAG_NAME;

  await app.fileManager.processFrontMatter(
    file,
    (fm: Record<string, unknown>) => {
      if (Object.prototype.hasOwnProperty.call(fm, tag)) {
        return;
      }
      fm[tag] = "";
    }
  );
}

/**
 * Seeds a scene note with the defaults every scene receives: the board's first
 * column and an empty timeframe property. Shared by creation and by notes that
 * join the project from outside the plugin so the two paths cannot drift.
 */
export async function applySceneDefaults(
  app: App,
  file: TFile,
  draft: MultipleSceneDraft
): Promise<void> {
  await applyDefaultKanbanStatus(app, file, draft);
  await applyDefaultTimeframe(app, file, draft);
}

/**
 * Adds notes that already exist in the scenes folder to the project and then
 * applies the same defaults a newly created scene receives. The per-file Add
 * action and the Add all bulk action both come through here.
 */
export async function addUnknownScenes(
  app: App,
  draftsStore: Writable<Draft[]>,
  draft: MultipleSceneDraft,
  fileNames: string[]
): Promise<void> {
  if (draft.format !== "scenes" || fileNames.length === 0) {
    return;
  }

  // A note can only be added once even if a caller lists it twice.
  const names = fileNames.filter(
    (name, index) => fileNames.indexOf(name) === index
  );

  draftsStore.update((allDrafts) => {
    return allDrafts.map((candidate) => {
      if (
        candidate.vaultPath !== draft.vaultPath ||
        candidate.format !== "scenes"
      ) {
        return candidate;
      }
      candidate.scenes = [
        ...candidate.scenes,
        ...names.map((title) => ({ title, indent: 0 })),
      ];
      candidate.unknownFiles = candidate.unknownFiles.filter(
        (name) => !names.includes(name)
      );
      return candidate;
    });
  });

  for (const name of names) {
    const file = app.vault.getAbstractFileByPath(
      scenePath(name, draft, app.vault)
    );
    if (file instanceof TFile) {
      await applySceneDefaults(app, file, draft);
    }
  }
}

export async function createScene(
  app: App,
  path: string,
  index: number,
  draft: MultipleSceneDraft,
  open: boolean
): Promise<void> {
  const template = draft.sceneTemplate ?? get(pluginSettings).sceneTemplate;
  const note = await createNoteWithPotentialTemplate(app, path, template);
  if (note === null) return;

  // The template (if any) is already applied, so this only fills in a missing
  // status and keeps whatever frontmatter the template wrote.
  await applySceneDefaults(app, note, draft);

  if (get(pluginSettings).writeProperty) {
    await app.fileManager.processFrontMatter(note, (fm: Record<string, unknown>) => {
      fm["longform-order"] = index;
    });
  }

  if (open) {
    void app.workspace.openLinkText(path, "/", false);
  }
}

export async function insertScene(
  app: App,
  draftsStore: Writable<Draft[]>,
  draft: MultipleSceneDraft,
  sceneName: string,
  vault: Vault,
  location: SceneInsertionLocation,
  open: boolean
) {
  if (!draft || draft.format !== "scenes") {
    return;
  }

  const newScenePath = scenePath(sceneName, draft, vault);
  if (!newScenePath) {
    return;
  }

  let insertedIndex = -1;
  draftsStore.update((allDrafts) => {
    return allDrafts.map((d) => {
      if (d.vaultPath !== draft.vaultPath || d.format !== "scenes") {
        return d;
      }
      if (location.at === "end") {
        d.scenes = [...d.scenes, { title: sceneName, indent: 0 }];
        insertedIndex = d.scenes.length - 1;
      } else {
        let index = d.scenes.length;
        let indent = 0;
        if (location.relativeTo !== null) {
          const relativeScene =
            d.scenes[location.relativeTo] ??
            d.scenes[d.scenes.length - 1];
          indent = relativeScene ? relativeScene.indent : 0;
          index =
            location.at === "before"
              ? location.relativeTo
              : location.relativeTo + 1;
          index = Math.max(0, Math.min(index, d.scenes.length));
        }
        d.scenes.splice(index, 0, { title: sceneName, indent });
        insertedIndex = index;
      }
      return d;
    });
  });

  if (insertedIndex < 0) {
    return;
  }

  await createScene(app, newScenePath, insertedIndex, draft, open);
}

export type NestedStringArray = (string | NestedStringArray)[];

export function setDraftOnFrontmatterObject(
  obj: Record<string, unknown>,
  draft: Draft
) {
  const longform: Record<string, unknown> = {};
  obj["longform"] = longform;
  longform["format"] = draft.format;
  if (draft.titleInFrontmatter) {
    longform["title"] = draft.title;
  }
  if (draft.draftTitle) {
    longform["draftTitle"] = draft.draftTitle;
  }
  if (draft.workflow) {
    longform["workflow"] = draft.workflow;
  }

  if (draft.format === "scenes") {
    longform["sceneFolder"] = draft.sceneFolder;
    longform["timeframeTagName"] = draft.timeframeTagName;
    longform["timeFormat"] = draft.timeFormat;
    longform["kanbanColumns"] = draft.kanbanColumns;
    longform["kanbanOutputPath"] = draft.kanbanOutputPath;
    if (draft.kanbanShowUnassigned) {
      longform["kanbanShowUnassigned"] = true;
    }
    if (!draft.kanbanSaveWordCounts) {
      longform["kanbanSaveWordCounts"] = false;
    }
    if (!draft.kanbanEnabled) {
      longform["kanbanEnabled"] = false;
    }
    if (!draft.kanbanIncludePlots) {
      longform["kanbanIncludePlots"] = false;
    }
    if (!draft.timelineEnabled) {
      longform["timelineEnabled"] = false;
    }
    longform["timelineOutputPath"] = draft.timelineOutputPath;
    if (!draft.plotGridEnabled) {
      longform["plotGridEnabled"] = false;
    }
    longform["plotGridOutputPath"] = draft.plotGridOutputPath;
    // Remove the retired project-level grid level key.
    delete longform["plotGridLevel"];
    longform["plotGridPlotsDir"] = draft.plotGridPlotsDir;
    longform["plotGridCharactersDir"] = draft.plotGridCharactersDir;
    if (
      typeof draft.autocompileMinutes === "number" &&
      draft.autocompileMinutes > 0
    ) {
      longform["autocompileMinutes"] = draft.autocompileMinutes;
    }
    longform["scenes"] = indentedScenesToArrays(draft.scenes);
    longform["plots"] = indentedScenesToArrays(draft.plots);
    longform["characters"] = indentedScenesToArrays(draft.characters);

    // Display names are pure presentation, so only a non-default value is
    // persisted. Empty values fall back to the defaults and are omitted too.
    const sceneDisplayName =
      draft.sceneDisplayName?.trim() || DEFAULT_SCENE_DISPLAY_NAME;
    if (sceneDisplayName !== DEFAULT_SCENE_DISPLAY_NAME) {
      longform["sceneDisplayName"] = sceneDisplayName;
    }
    const plotsDisplayName =
      draft.plotsDisplayName?.trim() || DEFAULT_PLOTS_DISPLAY_NAME;
    if (plotsDisplayName !== DEFAULT_PLOTS_DISPLAY_NAME) {
      longform["plotsDisplayName"] = plotsDisplayName;
    }
    const charactersDisplayName =
      draft.charactersDisplayName?.trim() || DEFAULT_CHARACTERS_DISPLAY_NAME;
    if (charactersDisplayName !== DEFAULT_CHARACTERS_DISPLAY_NAME) {
      longform["charactersDisplayName"] = charactersDisplayName;
    }

    // Custom groups are configuration only. An empty list is omitted, and
    // nothing here ever deletes a folder, note, or overlay.
    const noteGroups = (draft.noteGroups ?? [])
      .map((group) => {
        const name =
          typeof group.name === "string" ? group.name.trim() : "";
        const folder =
          typeof group.folder === "string" ? group.folder.trim() : "";
        return { group, name, folder };
      })
      .filter(({ name }) => name.length > 0);
    if (noteGroups.length > 0) {
      longform["noteGroups"] = noteGroups.map(({ group, name, folder }) => {
        const template =
          typeof group.template === "string" ? group.template.trim() : "";
        return {
          name,
          folder: folder.length > 0 ? folder : defaultNoteGroupFolder(name),
          ...(template.length > 0 ? { template } : {}),
          entries: indentedScenesToArrays(group.entries ?? []),
        };
      });
    }
    if (draft.sceneTemplate) {
      longform["sceneTemplate"] = draft.sceneTemplate;
    }
    if (draft.plotTemplate) {
      longform["plotTemplate"] = draft.plotTemplate;
    }
    if (draft.characterTemplate) {
      longform["characterTemplate"] = draft.characterTemplate;
    }
    longform["ignoredFiles"] = draft.ignoredFiles;
  }
}

export function indentedScenesToArrays(
  indented: IndentedScene[]
): NestedStringArray {
  const result: NestedStringArray = [];
  // track our current indentation level
  let currentIndent = 0;
  // array for the current indentation level
  let currentNesting: NestedStringArray = result;
  // memoized arrays so that later, lesser indents can use earlier-created array
  const nestingAt: Record<number, NestedStringArray> = {};
  nestingAt[0] = currentNesting;

  indented.forEach(({ title, indent }) => {
    if (indent > currentIndent) {
      // we're at a deeper indentation level than current,
      // so build up a nest and memoize it
      while (currentIndent < indent) {
        currentIndent = currentIndent + 1;
        const newNesting: NestedStringArray = [];
        currentNesting.push(newNesting);
        nestingAt[currentIndent] = newNesting;
        currentNesting = newNesting;
      }
    } else if (indent < currentIndent) {
      // we're at a lesser indentation level than current,
      // so drop back to previously memoized nesting
      currentNesting = nestingAt[indent];
      currentIndent = indent;
    }

    // actually insert the value
    currentNesting.push(title);
  });
  return result;
}

/**
 * Converts Longform's nested `scenes` arrays into a flat, indented list.
 *
 * This must not mutate `arr`: callers pass the metadata cache's frontmatter
 * array directly, and consuming it would leave later syncs with an empty
 * scene list.
 */
export function arraysToIndentedScenes(
  arr: unknown,
  result: IndentedScene[] = [],
  currentIndent = -1
): IndentedScene[] {
  if (arr instanceof Array) {
    let scenes = result;
    for (const item of arr as unknown[]) {
      const inner = arraysToIndentedScenes(item, [], currentIndent + 1);
      scenes = scenes.concat(inner);
    }
    return scenes;
  } else {
    return [
      {
        title: arr as string,
        indent: currentIndent,
      },
    ];
  }
}

export type NumberedScene = IndentedScene & {
  numbering: number[];
};

export function numberScenes(scenes: IndentedScene[]): NumberedScene[] {
  const numbering = [0];
  let lastNumberedIndent = 0;

  return scenes.map((scene) => {
    const { indent } = scene;
    if (indent > lastNumberedIndent) {
      let fill = lastNumberedIndent + 1;
      while (fill <= indent) {
        numbering[fill] = 1;
        fill = fill + 1;
      }
      numbering[indent] = 0;
    } else if (indent < lastNumberedIndent) {
      const start = indent + 1;
      numbering.splice(start, numbering.length - start);
    }
    lastNumberedIndent = indent;

    numbering[indent] = numbering[indent] + 1;
    return {
      ...scene,
      numbering: [...numbering],
    };
  });
}

export function formatSceneNumber(numbering: number[]): string {
  return numbering.join(".");
}

export async function insertDraftIntoFrontmatter(
  app: App,
  path: string,
  draft: Draft
) {
  const exists = await app.vault.adapter.exists(path);
  if (!exists) {
    await app.vault.create(path, "");
  }

  const file = app.vault.getAbstractFileByPath(path);
  if (!(file instanceof TFile)) {
    // TODO: error?
    return;
  }
  try {
    await app.fileManager.processFrontMatter(file, (fm) => {
      setDraftOnFrontmatterObject(fm as Record<string, unknown>, draft);
    });
  } catch (error) {
    console.error(
      "[Longform Extended] insertDraftIntoFrontmatter: processFrontMatter error:",
      error
    );
  }
}
