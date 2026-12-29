import { describe, expect, it } from "vitest";

import {
  requiredExpandedWidth,
  shouldCompactTabs,
  type TabFitMetrics,
} from "src/view/explorer/fit-tabs";

describe("fit-tabs", () => {
  it("returns zero for an empty tab list", () => {
    expect(requiredExpandedWidth([], 8, false)).toBe(0);
    expect(requiredExpandedWidth([], 8, true)).toBe(0);
  });

  it("measures the same required width in expanded and compact states", () => {
    const expanded: TabFitMetrics[] = [
      { width: 100, labelWidth: 50, marginLeft: 0, marginRight: 4 },
      { width: 120, labelWidth: 70, marginLeft: 0, marginRight: 4 },
    ];
    const compact: TabFitMetrics[] = [
      { width: 50, labelWidth: 50, marginLeft: 0, marginRight: 4 },
      { width: 50, labelWidth: 70, marginLeft: 0, marginRight: 4 },
    ];

    expect(requiredExpandedWidth(expanded, 8, false)).toBe(236);
    expect(requiredExpandedWidth(compact, 8, true)).toBe(236);
  });

  it("includes column gaps and horizontal margins", () => {
    const tabs: TabFitMetrics[] = [
      { width: 40, labelWidth: 30, marginLeft: 2, marginRight: 4 },
      { width: 50, labelWidth: 60, marginLeft: 3, marginRight: 5 },
      { width: 20, labelWidth: 10, marginLeft: 1, marginRight: 2 },
    ];

    expect(requiredExpandedWidth(tabs, 10, true)).toBe(247);
  });

  it("compacts only when the expanded tabs exceed the available width", () => {
    expect(shouldCompactTabs(300, 300)).toBe(false);
    expect(shouldCompactTabs(301, 300)).toBe(true);
    expect(shouldCompactTabs(299.5, 300)).toBe(false);
  });
});
