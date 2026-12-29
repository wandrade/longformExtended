import { describe, expect, it } from "vitest";
import {
  CompileStepKind,
  type CompileContext,
  type CompileSceneInput,
} from "../../../src/compile/steps/abstract-compile-step";
import {
  RemoveTasksStep,
  removeTasksFromContent,
} from "../../../src/compile/steps/remove-tasks";

function context(kind: CompileStepKind): CompileContext {
  return {
    kind,
    optionValues: {},
    projectPath: "Books/My/Book.md",
    draft: {} as any,
    app: {} as any,
    utilities: { normalizePath: (path) => path },
  };
}

describe("Removing Tasks", () => {
  it("removes checked and unchecked task items with each Markdown list marker", () => {
    expect(
      removeTasksFromContent(
        "- [ ] unchecked dash\n* [x] checked star\n+ [X] checked plus\nKeep this"
      )
    ).toEqual("Keep this");
  });

  it("skips a blank line following a task item", () => {
    expect(
      removeTasksFromContent("Before\n- [ ] task\n\nAfter")
    ).toEqual("Before\nAfter");
  });

  it("preserves task-like lines inside fenced code blocks", () => {
    expect(
      removeTasksFromContent(
        "Before\n```markdown\n- [ ] example\n```\n- [ ] actual task\nAfter"
      )
    ).toEqual("Before\n```markdown\n- [ ] example\n```\nAfter");
  });

  it("preserves tilde-fenced code blocks", () => {
    expect(
      removeTasksFromContent("~~~markdown\n+ [ ] example\n~~~\n* [ ] actual task")
    ).toEqual("~~~markdown\n+ [ ] example\n~~~");
  });

  it("removes tasks from scenes and manuscripts", () => {
    const scenes = RemoveTasksStep.compile(
      [
        {
          path: "Books/My/Scenes/One.md",
          name: "One",
          contents: "Keep\n- [ ] task",
          metadata: {} as any,
        },
      ],
      context(CompileStepKind.Scene)
    ) as CompileSceneInput[];
    expect(scenes[0].contents).toBe("Keep");

    const manuscript = RemoveTasksStep.compile(
      { contents: "Keep\n- [x] task" },
      context(CompileStepKind.Manuscript)
    ) as { contents: string };
    expect(manuscript.contents).toBe("Keep");
  });
});
