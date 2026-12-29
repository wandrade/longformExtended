import type { CompileContext, CompileInput } from "..";
import {
  CompileStepKind,
  makeBuiltinStep,
  typeMismatchError,
} from "./abstract-compile-step";

const FRONTMATTER_REGEX = /^---\n(?<yaml>(?:.*?\n)*?)---/m;

function stripFrontmatter(contents: string): string {
  return contents.replace(FRONTMATTER_REGEX, "");
}

export const StripFrontmatterStep = makeBuiltinStep({
  id: "strip-frontmatter",
  description: {
    name: "Strip Frontmatter",
    description:
      "Removes the YAML frontmatter section from the scene or manuscript.",
    availableKinds: [CompileStepKind.Scene, CompileStepKind.Manuscript],
    options: [],
  },
  compile(input: CompileInput, context: CompileContext): CompileInput {
    if (context.kind === CompileStepKind.Scene) {
      if (!Array.isArray(input)) {
        throw typeMismatchError("scene[]", context.kind, context);
      }
      return input.map((sceneInput) => {
        const contents = stripFrontmatter(sceneInput.contents);
        return {
          ...sceneInput,
          contents,
        };
      });
    } else {
      if (Array.isArray(input)) {
        throw typeMismatchError("manuscript", context.kind, context);
      }
      return {
        ...input,
        contents: stripFrontmatter(input.contents),
      };
    }
  },
});
