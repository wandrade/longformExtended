import { describe, expect, it, vi } from "vitest";

import type LongformExtendedPlugin from "../../src/main";
import { startNewSession } from "../../src/commands/word-counts";

function invoke(
  plugin: Pick<LongformExtendedPlugin, "writingSessionTracker">
): void {
  const command = startNewSession(plugin as LongformExtendedPlugin);
  (command.callback as () => void)();
}

describe("start new writing session command", () => {
  it("does nothing when no writing session tracker is available", () => {
    expect(() => invoke({ writingSessionTracker: null })).not.toThrow();
  });

  it("starts a session on the plugin tracker", () => {
    const tracker = { startNewSession: vi.fn() };

    invoke({
      writingSessionTracker: tracker as unknown as LongformExtendedPlugin["writingSessionTracker"],
    });

    expect(tracker.startNewSession).toHaveBeenCalledTimes(1);
  });
});
