/**
 * calibrate.ts — Error Recovery
 *
 * When a shot misses, calibrate captures the error,
 * feeds it back, and retries with corrections.
 */

export interface CalibrationResult {
  attempt: number;
  maxAttempts: number;
  resolved: boolean;
  errorFeedback: string;
}

/**
 * Build a correction prompt from prior errors.
 * The caller is responsible for passing this back to the LLM and retrying.
 */
export function buildCorrectionPrompt(
  originalPrompt: string,
  errors: string[],
  attempt: number,
): string {
  return [
    `The previous attempt (${attempt}) failed. Errors encountered:`,
    '',
    ...errors.map(e => `  - ${e}`),
    '',
    'Please correct the changes to fix these errors.',
    'Original task: ' + originalPrompt,
  ].join('\n');
}

/**
 * Attempt to recover from a failed shot.
 * Returns a CalibrationResult indicating whether to retry.
 */
export async function calibrate(
  originalPrompt: string,
  errors: string[],
  attempt = 1,
  maxAttempts = 3,
): Promise<CalibrationResult> {
  const resolved = errors.length === 0;
  const errorFeedback = resolved
    ? ''
    : buildCorrectionPrompt(originalPrompt, errors, attempt);

  return {
    attempt,
    maxAttempts,
    resolved,
    errorFeedback,
  };
}
