import { TFile, type TAbstractFile } from "obsidian";

export function isFile(file: TAbstractFile): boolean {
  return file instanceof TFile;
}
