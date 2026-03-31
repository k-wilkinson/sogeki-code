/**
 * calibrate.ts — Error Recovery
 *
 * When a shot misses, calibrate captures the error,
 * feeds it back, and retries with corrections.
 *
 * Phase 3 implementation target. See docs/ROADMAP.md.
 */

export interface CalibrationResult {
  attempt: number;
  maxAttempts: number;
  resolved: boolean;
  errorFeedback: string;
}

/**
 * Attempt to recover from a failed shot.
 */
export async function calibrate(
  _originalPrompt: string,
  _errors: string[],
  _attempt?: number,
  _maxAttempts?: number
): Promise<CalibrationResult> {
  // TODO: Phase 3
  // - Capture error output (typecheck, lint, test)
  // - Build correction prompt with original context + errors
  // - Send to LLM for corrected output
  // - Retry up to maxAttempts (default: 3)
  throw new Error('Not implemented — Phase 3');
}
