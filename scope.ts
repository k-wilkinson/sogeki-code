/**
 * scope.ts — Target Acquisition
 *
 * Scans the codebase, resolves targets, and builds a picture of
 * what's in the crosshairs. This is the "aim" before the "aim" —
 * determining WHAT to look at before figuring out HOW to change it.
 *
 * Phase 1 implementation target. See docs/ROADMAP.md.
 */

export interface FileEntry {
  path: string;
  relativePath: string;
  language: string;
  size: number;
}

export interface DependencyGraph {
  nodes: Map<string, FileEntry>;
  edges: Map<string, string[]>; // file -> files it imports
}

export interface Convention {
  type: 'indent' | 'naming' | 'quotes' | 'semicolons';
  value: string;
  confidence: number;
}

export interface ScopeResult {
  files: FileEntry[];
  graph: DependencyGraph;
  conventions: Convention[];
  language: string;
  rootDir: string;
}

/**
 * Scan a target path and return all files in scope.
 */
export async function acquireTarget(_targetPath: string): Promise<ScopeResult> {
  // TODO: Phase 1
  // - Recursive directory scan
  // - .gitignore filtering
  // - Language detection
  // - Dependency graph building
  // - Convention detection
  throw new Error('Not implemented — Phase 1');
}
