import type { CompileContext, CompileInput } from "..";
import {
  CompileStepKind,
  makeBuiltinStep,
  typeMismatchError,
} from "./abstract-compile-step";

const STRIKETHROUGH_REGEX = /~~(.*?)~~/gm;

export const RemoveStrikethroughsStep = makeBuiltinStep({
  id: "remove-strikethroughs",
  description: {
    name: "Remove Strikethroughs",
    description: "Removes struck-through ~~text~~.",
    availableKinds: [CompileStepKind.Scene, CompileStepKind.Manuscript],
    options: [],
  },
  compile(input: CompileInput, context: CompileContext): CompileInput {
    if (context.kind === CompileStepKind.Scene) {
      if (!Array.isArray(input)) {
        throw typeMismatchError("scene[]", context.kind, context);
      }
      return input.map((sceneInput) => {
        return {
          ...sceneInput,
          contents: sceneInput.contents.replace(STRIKETHROUGH_REGEX, () => ""),
        };
      });
    } else {
      if (Array.isArray(input)) {
        throw typeMismatchError("manuscript", context.kind, context);
      }
      return {
        ...input,
        contents: input.contents.replace(STRIKETHROUGH_REGEX, () => ""),
      };
    }
  },
});
