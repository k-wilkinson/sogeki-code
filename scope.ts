/**
 * scope.ts — Target Acquisition
 *
 * Scans the codebase, resolves targets, and builds a picture of
 * what's in the crosshairs. This is the "aim" before the "aim" —
 * determining WHAT to look at before figuring out HOW to change it.
 */

import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import ignore from 'ignore';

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

const LANGUAGE_MAP: Record<string, string> = {
  '.ts': 'typescript', '.tsx': 'typescript',
  '.js': 'javascript', '.jsx': 'javascript', '.mjs': 'javascript', '.cjs': 'javascript',
  '.py': 'python',
  '.go': 'go',
  '.rs': 'rust',
  '.java': 'java',
  '.cs': 'csharp',
  '.cpp': 'cpp', '.cc': 'cpp', '.cxx': 'cpp', '.h': 'cpp', '.hpp': 'cpp',
  '.c': 'c',
  '.rb': 'ruby',
  '.php': 'php',
  '.swift': 'swift',
  '.kt': 'kotlin',
  '.json': 'json',
  '.yaml': 'yaml', '.yml': 'yaml',
  '.md': 'markdown',
  '.css': 'css', '.scss': 'scss', '.less': 'less',
  '.html': 'html', '.htm': 'html',
  '.sh': 'shell', '.bash': 'shell',
  '.sql': 'sql',
};

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt',
  '__pycache__', '.pytest_cache', 'venv', '.venv', 'env',
  'target', 'vendor', '.cargo',
  'coverage', '.nyc_output',
  '.DS_Store',
]);

const MAX_FILE_SIZE = 512 * 1024; // 512 KB — skip binary/generated files

async function loadGitignore(dir: string): Promise<ReturnType<typeof ignore>> {
  const ig = ignore();
  ig.add(['.git', 'node_modules', 'dist', 'build']);
  try {
    const content = await readFile(join(dir, '.gitignore'), 'utf8');
    ig.add(content);
  } catch {
    // No .gitignore, that's fine
  }
  return ig;
}

async function scanDir(
  dir: string,
  rootDir: string,
  ig: ReturnType<typeof ignore>,
  files: FileEntry[],
): Promise<void> {
  let entries: Awaited<ReturnType<typeof readdir>>;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;

    const fullPath = join(dir, entry.name);
    const rel = relative(rootDir, fullPath).replace(/\\/g, '/');

    if (ig.ignores(rel)) continue;

    if (entry.isDirectory()) {
      await scanDir(fullPath, rootDir, ig, files);
    } else if (entry.isFile()) {
      const ext = extname(entry.name).toLowerCase();
      const language = LANGUAGE_MAP[ext];
      if (!language) continue; // skip binaries, unknown formats

      let size = 0;
      try {
        const s = await stat(fullPath);
        size = s.size;
        if (size > MAX_FILE_SIZE) continue;
      } catch {
        continue;
      }

      files.push({ path: fullPath, relativePath: rel, language, size });
    }
  }
}

function detectConventions(files: FileEntry[]): Convention[] {
  // Very lightweight: just return common conventions without reading file content.
  // A deeper implementation would sample file contents.
  return [];
}

function dominantLanguage(files: FileEntry[]): string {
  const counts: Record<string, number> = {};
  for (const f of files) counts[f.language] = (counts[f.language] ?? 0) + 1;
  let top = 'unknown';
  let max = 0;
  for (const [lang, count] of Object.entries(counts)) {
    if (count > max) { max = count; top = lang; }
  }
  return top;
}

/**
 * Scan a target path and return all files in scope.
 */
export async function acquireTarget(targetPath: string): Promise<ScopeResult> {
  const ig = await loadGitignore(targetPath);
  const files: FileEntry[] = [];

  const s = await stat(targetPath);
  if (s.isFile()) {
    const ext = extname(targetPath).toLowerCase();
    files.push({
      path: targetPath,
      relativePath: targetPath,
      language: LANGUAGE_MAP[ext] ?? 'unknown',
      size: s.size,
    });
  } else {
    await scanDir(targetPath, targetPath, ig, files);
  }

  const nodes = new Map(files.map(f => [f.relativePath, f]));
  const edges = new Map(files.map(f => [f.relativePath, [] as string[]]));

  return {
    files,
    graph: { nodes, edges },
    conventions: detectConventions(files),
    language: dominantLanguage(files),
    rootDir: targetPath,
  };
}
