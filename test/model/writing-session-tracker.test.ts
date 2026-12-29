import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { get } from "svelte/store";
import type { Vault } from "obsidian";

import {
  countWords,
  WritingSessionTracker,
} from "../../src/model/writing-session-tracker";
import {
  draftWordCounts,
  sessions,
  pluginSettings,
} from "../../src/model/stores";
import { DEFAULT_SETTINGS } from "../../src/model/types";

const trackers: WritingSessionTracker[] = [];

function makeTracker(): WritingSessionTracker {
  const statusBarItem = {
    hidden: false,
    setText: vi.fn(),
  };
  const statusBarContainer = {
    classList: { add: vi.fn() },
    addEventListener: vi.fn(),
    createSpan: vi.fn(() => statusBarItem),
  } as unknown as HTMLElement;
  const tracker = new WritingSessionTracker(
    [],
    statusBarContainer,
    () => undefined,
    {} as Vault
  );
  trackers.push(tracker);
  return tracker;
}

beforeEach(() => {
  sessions.set([]);
  draftWordCounts.set({});
  pluginSettings.set({ ...DEFAULT_SETTINGS });
});

afterEach(() => {
  for (const tracker of trackers) {
    tracker.destroy();
  }
  trackers.length = 0;
});

describe("countWords", () => {
  it("counts basic space-delimited words", () => {
    expect(countWords("Hello world")).toBe(2);
    expect(countWords("one two three four five")).toBe(5);
    expect(countWords("a")).toBe(1);
  });

  it("handles multiple spaces", () => {
    expect(countWords("Hello    world")).toBe(2);
    expect(countWords("  leading")).toBe(1);
    expect(countWords("trailing  ")).toBe(1);
  });

  it("handles newlines", () => {
    expect(countWords("Hello\nworld")).toBe(2);
    expect(countWords("line1\nline2\nline3")).toBe(3);
  });

  it("handles empty string", () => {
    expect(countWords("")).toBe(0);
  });

  it("counts numbers as words", () => {
    expect(countWords("12345")).toBe(1);
    expect(countWords("hello 123 world")).toBe(3);
  });

  it("counts comma-separated numbers as one word", () => {
    expect(countWords("1,000")).toBe(1);
    expect(countWords("1,000,000")).toBe(1);
  });

  it("counts decimal numbers as one word", () => {
    expect(countWords("1,000.50")).toBe(1);
    expect(countWords("3.14")).toBe(1);
  });

  it("strips bold markers", () => {
    expect(countWords("**bold**")).toBe(1);
    expect(countWords("**bold** and **more**")).toBe(3);
  });

  it("strips italic markers", () => {
    expect(countWords("*italic*")).toBe(1);
    expect(countWords("_italic_")).toBe(1);
  });

  it("strips wiki links", () => {
    expect(countWords("[[link]]")).toBe(1);
    expect(countWords("[[File|Alias]]")).toBe(1);
  });

  it("strips external links", () => {
    expect(countWords("[text](url)")).toBe(1);
  });

  it("strips heading markers", () => {
    expect(countWords("# Header")).toBe(1);
    expect(countWords("## Subheader")).toBe(1);
  });

  it("removes YAML frontmatter", () => {
    expect(countWords("---\ntitle: x\n---\n\nBody text")).toBe(2);
  });

  it("strips HTML comments", () => {
    expect(countWords("Hello <!-- comment --> world")).toBe(2);
  });

  it("strips markdown comments", () => {
    expect(countWords("Hello %% comment %% world")).toBe(2);
  });

  it("counts hyphenated words as one word", () => {
    expect(countWords("well-known")).toBe(1);
    expect(countWords("up-to-date")).toBe(1);
  });

  it("counts CJK characters individually", () => {
    expect(countWords("日本語")).toBe(3);
    expect(countWords("東京")).toBe(2);
  });

  it("handles markdown code inlines", () => {
    // NB: backticks are stripped by the markdown regex, so `code`
    // becomes `code` and counts as a word. Existing behavior.
    expect(countWords("text `code` text")).toBe(3);
  });

  it("strips inline dataview", () => {
    expect(countWords("text `=this.field` text")).toBe(2);
  });

  it("handles real-world paragraph text", () => {
    const text = "The quick brown fox jumps over the lazy dog.";
    expect(countWords(text)).toBe(9);
  });

  describe("flag combinations with mixed content", () => {
    const mixed = "Hello <!-- html --> **bold** %% md %% world";

    it("strips comments and markdown when both flags active", () => {
      expect(countWords(mixed, true, true), "comments removed first, then ** stripped — clean word count").toBe(3);
    });

    it("strips only markdown, preserves %% comments", () => {
      expect(countWords(mixed, true, false), "md strips ** and > but %% is left intact so it acts as word-delimiter for md").toBe(6);
    });

    it("strips only comments, preserves markdown syntax", () => {
      expect(countWords(mixed, false, true), "* is not in the word character class, so **bold** becomes bold").toBe(3);
    });

    it("preserves all syntax when processing disabled", () => {
      expect(countWords(mixed, false, false), "raw text — all HTML, markdown, and %% tokens counted as-is").toBe(7);
    });
  });

  it("counts contractions with apostrophes as a single word", () => {
    expect.soft(countWords("Can't"), '"Can\'t" should be 1 word').toBe(1);
    expect.soft(countWords("don't"), '"don\'t" should be 1 word').toBe(1);
    expect.soft(countWords("it's"), '"it\'s" should be 1 word').toBe(1);
    expect.soft(countWords("won't"), '"won\'t" should be 1 word').toBe(1);
    expect.soft(countWords("o'clock"), '"o\'clock" should be 1 word').toBe(1);
    expect.soft(countWords("won't don't can't"), 'phrase with 3 contractions should be 3 words').toBe(3);
  });

  it("counts contractions with curly apostrophes as a single word", () => {
    expect(countWords("can’t won’t")).toBe(2);
  });

  it("does not count standalone apostrophes as words", () => {
    expect(countWords("a ' b")).toBe(2);
    expect(countWords("‘quoted’")).toBe(1);
  });

  it("removes inline dataview before stripping markdown comments", () => {
    expect(countWords('Before `$= "%%"` text %%hidden many words%% after')).toBe(3);
  });
});

describe("WritingSessionTracker", () => {
  it("starts a session without an explicit counts argument", () => {
    const tracker = makeTracker();

    const session = tracker.startNewSession();

    expect(get(sessions)[0]).toBe(session);
    expect(session.total).toBe(0);
    expect(session.drafts).toEqual({});
  });

  it("updates the latest session from optional counts", () => {
    const tracker = makeTracker();
    const path = "Books/My/Book.md";

    tracker.startNewSession({ [path]: 10 });
    tracker.tickSession({ [path]: 15 });

    expect(get(sessions)[0].total).toBe(5);
    expect(get(sessions)[0].drafts[path].total).toBe(5);
  });

  it("returns safely when the latest session disappears", () => {
    const path = "Books/My/Book.md";
    const tracker = makeTracker();
    tracker.startNewSession({ [path]: 10 });
    vi.spyOn(tracker, "startNewSession").mockImplementation(
      () => undefined as never
    );
    sessions.set([]);

    expect(() => tracker.tickSession({ [path]: 15 })).not.toThrow();
    expect(get(sessions)).toEqual([]);
  });
});
