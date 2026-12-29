import type { Draft } from "./types";

export type DraftSortDirection = "asc" | "desc";

export function isDraftSortDirection(
  value: unknown
): value is DraftSortDirection {
  return value === "asc" || value === "desc";
}

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

/**
 * The user-facing name a draft is sorted by. Mirrors `draftTitle` in
 * draft-utils: the `draftTitle` when set, otherwise the full vault path, which
 * is what the UI shows. Kept inline rather than imported so this module stays
 * free of the richer model dependencies.
 */
export function draftSortKey(draft: Draft): string {
  return draft.draftTitle ?? draft.vaultPath;
}

/**
 * Returns a new array of drafts ordered by name. Ties are broken by vault
 * path so the result is deterministic even when two drafts share a name.
 * The vault-path tie-break stays ascending in both directions.
 */
export function sortDrafts(
  drafts: Draft[],
  direction: DraftSortDirection = "asc"
): Draft[] {
  const sign = direction === "desc" ? -1 : 1;
  return [...drafts].sort((a, b) => {
    const byName = collator.compare(draftSortKey(a), draftSortKey(b));
    if (byName !== 0) {
      return byName * sign;
    }
    return collator.compare(a.vaultPath, b.vaultPath);
  });
}

/**
 * The draft considered "latest": the one with the greatest name, regardless
 * of the display direction.
 */
export function latestDraft(drafts: Draft[]): Draft | undefined {
  if (drafts.length === 0) {
    return undefined;
  }
  const ascending = sortDrafts(drafts, "asc");
  return ascending[ascending.length - 1];
}
