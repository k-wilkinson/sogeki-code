/**
 * shoot.ts — Change Execution
 *
 * Takes the LLM's response and applies it to the filesystem.
 * Atomic writes, rollback support, post-shot validation.
 */

import { copyFile, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';

export interface Change {
  path: string;
  type: 'modify' | 'create' | 'delete';
  /** For 'modify': the exact text to find */
  search?: string;
  /** For 'modify': the replacement text */
  replace?: string;
  /** For 'create': the full file content */
  content?: string;
  diff?: string;
}

export interface ShotResult {
  changes: Change[];
  success: boolean;
  errors: string[];
}

interface Rollback {
  type: 'restore' | 'delete';
  path: string;
  backup?: string;
}

function tmpPath(): string {
  return join(tmpdir(), `sogeki-${randomBytes(6).toString('hex')}.tmp`);
}

async function applyChange(
  change: Change,
  rootDir: string,
  rollbacks: Rollback[],
): Promise<void> {
  const absPath = change.path.startsWith('/') || change.path.match(/^[A-Za-z]:/)
    ? change.path
    : join(rootDir, change.path);

  if (change.type === 'delete') {
    const backup = tmpPath();
    await copyFile(absPath, backup);
    rollbacks.push({ type: 'restore', path: absPath, backup });
    await unlink(absPath);
    return;
  }

  if (change.type === 'create') {
    if (change.content === undefined) throw new Error(`create change missing "content" for ${change.path}`);
    // If file already exists, back it up for rollback
    let existed = false;
    const backup = tmpPath();
    try {
      await copyFile(absPath, backup);
      existed = true;
    } catch {
      // File didn't exist, nothing to back up
    }
    rollbacks.push(existed
      ? { type: 'restore', path: absPath, backup }
      : { type: 'delete', path: absPath },
    );
    await mkdir(dirname(absPath), { recursive: true });
    const tmp = tmpPath();
    await writeFile(tmp, change.content, 'utf8');
    await rename(tmp, absPath);
    return;
  }

  if (change.type === 'modify') {
    if (change.search === undefined || change.replace === undefined) {
      throw new Error(`modify change missing "search"/"replace" for ${change.path}`);
    }
    const original = await readFile(absPath, 'utf8');
    if (!original.includes(change.search)) {
      throw new Error(
        `Could not find search string in ${change.path}.\n` +
        `Expected to find:\n${change.search}`,
      );
    }
    const backup = tmpPath();
    await copyFile(absPath, backup);
    rollbacks.push({ type: 'restore', path: absPath, backup });

    const updated = original.replace(change.search, change.replace);
    const tmp = tmpPath();
    await writeFile(tmp, updated, 'utf8');
    await rename(tmp, absPath);
    return;
  }
}

async function executeRollbacks(rollbacks: Rollback[]): Promise<void> {
  for (const rb of rollbacks.reverse()) {
    try {
      if (rb.type === 'restore' && rb.backup) {
        await rename(rb.backup, rb.path);
      } else if (rb.type === 'delete') {
        await unlink(rb.path);
      }
    } catch {
      // Best-effort rollback
    }
  }
}

/**
 * Apply changes to the filesystem.
 */
export async function shoot(changes: Change[], rootDir = process.cwd()): Promise<ShotResult> {
  const rollbacks: Rollback[] = [];
  const errors: string[] = [];
  const applied: Change[] = [];

  for (const change of changes) {
    try {
      await applyChange(change, rootDir, rollbacks);
      applied.push(change);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`[${change.type}] ${change.path}: ${message}`);

      // Roll back everything applied so far
      await executeRollbacks(rollbacks);

      return { changes: applied, success: false, errors };
    }
  }

  // Clean up backup temps on success
  for (const rb of rollbacks) {
    if (rb.backup) {
      try { await unlink(rb.backup); } catch { /* ignore */ }
    }
  }

  return { changes: applied, success: true, errors: [] };
}

/**
 * Preview changes without applying (--explain mode).
 */
export function dryRun(changes: Change[]): string {
  if (changes.length === 0) return '  No changes planned.';

  const lines: string[] = [];
  for (const c of changes) {
    if (c.type === 'modify') {
      lines.push(`  ~ ${c.path}`);
      lines.push(`    - ${(c.search ?? '').split('\n')[0]}...`);
      lines.push(`    + ${(c.replace ?? '').split('\n')[0]}...`);
    } else if (c.type === 'create') {
      lines.push(`  + ${c.path}`);
    } else if (c.type === 'delete') {
      lines.push(`  - ${c.path}`);
    }
  }
  return lines.join('\n');
}
