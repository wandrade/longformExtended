/**
 * Attribute set on a tab list when its labels no longer fit on one row. The
 * tab components style their labels off this attribute so the switch to
 * icon-only tabs is driven by the measured content width rather than a fixed
 * breakpoint (note group labels and counts are configurable).
 */
export const TAB_LIST_COMPACT_ATTRIBUTE = "data-longform-tabs-compact";

export type TabFitMetrics = {
  /** Button border-box width as currently rendered. */
  width: number;
  /** Natural border-box width of the tab's label span. */
  labelWidth: number;
  marginLeft: number;
  marginRight: number;
};

/**
 * Width the tab list needs to show every label on a single row. In compact
 * mode the label is absolutely positioned (out of flow) so the rendered button
 * width is the icon-only width; in expanded mode it already includes the
 * label. Both states are normalised to the same expanded width here.
 */
export function requiredExpandedWidth(
  tabs: TabFitMetrics[],
  columnGap: number,
  compact: boolean
): number {
  if (tabs.length === 0) {
    return 0;
  }

  let total = columnGap * (tabs.length - 1);
  for (const tab of tabs) {
    const compactWidth = compact ? tab.width : tab.width - tab.labelWidth;
    total += compactWidth + tab.labelWidth + tab.marginLeft + tab.marginRight;
  }
  return total;
}

export function shouldCompactTabs(
  requiredWidth: number,
  availableWidth: number
): boolean {
  return requiredWidth > availableWidth;
}

function readTabMetrics(node: HTMLElement): TabFitMetrics[] {
  const metrics: TabFitMetrics[] = [];
  for (const child of Array.from(node.children)) {
    if (!(child instanceof HTMLElement)) {
      continue;
    }
    const style = getComputedStyle(child);
    const label = child.querySelector<HTMLElement>(".tab-label");
    metrics.push({
      width: child.getBoundingClientRect().width,
      labelWidth: label ? label.getBoundingClientRect().width : 0,
      marginLeft: parseFloat(style.marginLeft) || 0,
      marginRight: parseFloat(style.marginRight) || 0,
    });
  }
  return metrics;
}

/**
 * Svelte action for a tab list: adds the compact attribute exactly when the
 * expanded tabs would wrap, and removes it again when the pane grows or the
 * labels shorten. Observes both resizing and label/group changes.
 */
export function fitTabs(node: HTMLElement): { destroy(): void } {
  let compact = false;

  const measure = () => {
    const style = getComputedStyle(node);
    const availableWidth =
      node.getBoundingClientRect().width -
      (parseFloat(style.borderLeftWidth) || 0) -
      (parseFloat(style.borderRightWidth) || 0) -
      (parseFloat(style.paddingLeft) || 0) -
      (parseFloat(style.paddingRight) || 0);
    const columnGap = parseFloat(style.columnGap) || 0;
    const requiredWidth = requiredExpandedWidth(
      readTabMetrics(node),
      columnGap,
      compact
    );
    const nextCompact = shouldCompactTabs(requiredWidth, availableWidth);
    if (nextCompact === compact) {
      return;
    }
    compact = nextCompact;
    if (compact) {
      node.setAttribute(TAB_LIST_COMPACT_ATTRIBUTE, "");
    } else {
      node.removeAttribute(TAB_LIST_COMPACT_ATTRIBUTE);
    }
  };

  const resizeObserver = new ResizeObserver(measure);
  resizeObserver.observe(node);
  const mutationObserver = new MutationObserver(measure);
  mutationObserver.observe(node, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  measure();

  return {
    destroy() {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    },
  };
}
