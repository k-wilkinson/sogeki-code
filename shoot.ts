/**
 * shoot.ts — Change Execution
 *
 * Takes the LLM's response and applies it to the filesystem.
 * Atomic writes, rollback support, post-shot validation.
 *
 * Phase 1 implementation target. See docs/ROADMAP.md.
 */

export interface Change {
  path: string;
  type: 'modify' | 'create' | 'delete';
  content?: string;
  diff?: string;
}

export interface ShotResult {
  changes: Change[];
  success: boolean;
  errors: string[];
}

/**
 * Apply changes to the filesystem.
 */
export async function shoot(_changes: Change[]): Promise<ShotResult> {
  // TODO: Phase 1
  // - Write to temp files first
  // - Validate (typecheck, lint if configured)
  // - Atomic move to final location
  // - Rollback on failure
  throw new Error('Not implemented — Phase 1');
}

/**
 * Preview changes without applying (--explain mode).
 */
export function dryRun(_changes: Change[]): string {
  // TODO: Phase 4
  throw new Error('Not implemented — Phase 4');
}
