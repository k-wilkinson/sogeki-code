/**
 * aim.ts — Context Analysis
 *
 * Builds the LLM prompt context from scoped files.
 * This is where precision comes from — a focused context window
 * with only what the model needs to see.
 *
 * Phase 1 implementation target. See docs/ROADMAP.md.
 */

import type { ScopeResult } from './scope.js';

export interface AimResult {
  systemPrompt: string;
  contextFiles: { path: string; content: string }[];
  totalTokens: number;
  strategy: 'narrow' | 'wide' | 'kabuto';
}

/**
 * Build a focused context for the LLM from the scoped files.
 */
export async function aim(
  _scope: ScopeResult,
  _userPrompt: string,
  _maxTokens?: number
): Promise<AimResult> {
  // TODO: Phase 1
  // - Select relevant files based on target + prompt
  // - Include direct imports for narrow aim
  // - Count tokens and trim to fit context window
  // - Detect and include relevant conventions
  throw new Error('Not implemented — Phase 1');
}
