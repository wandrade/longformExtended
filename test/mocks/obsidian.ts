/**
 * Minimal runtime stub for the `obsidian` package, which ships type
 * definitions only. Tests that exercise model logic need `normalizePath`.
 */
export function normalizePath(path: string): string {
  return path
    .replace(/\\/g, "/")
    .replace(/\/+/g, "/")
    .replace(/^\/+/, "")
    .replace(/\/+$/, "");
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  _wait: number,
  _immediate?: boolean
): T {
  return fn;
}

export abstract class TAbstractFile {
  path = "";
  vault: unknown = null;
}

/** Runtime stand-in for Obsidian's TFile, for `instanceof` checks. */
export class TFile extends TAbstractFile {
  stat = { ctime: 0, mtime: 0, size: 0 };
  basename = "";
  extension = "";
  name = "";
  parent: unknown = null;
}

export class Vault {}

/** Runtime stand-in for Obsidian's Notice, for modules that import it. */
export class Notice {
  constructor(public message: string) {}
}

export type MemoryFile = { content: string; mtime: number };

/** Shared in-memory `DataAdapter.rename`, so adapter mocks can exercise it. */
export function rename(
  files: Map<string, MemoryFile>,
  from: string,
  to: string
): void {
  const file = files.get(from);
  if (!file) {
    throw new Error(`No such file: ${from}`);
  }
  files.delete(from);
  files.set(to, file);
}


