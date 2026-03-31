import chalk from 'chalk';

/**
 * sogeki-code status vocabulary.
 *
 * Every user-facing message passes through here.
 * The personality is the product — don't bypass this for "plain" output.
 */

const RED = chalk.hex('#E24B4A');
const DIM = chalk.dim;
const BOLD = chalk.bold;

export const STATUS = {
  // Lifecycle
  SCANNING:      `${RED('⊕')} Locking on...`,
  ACQUIRED:      `${RED('◎')} Target acquired`,
  PLANNING:      `${RED('⊕')} Calculating trajectory...`,
  EXECUTING:     `${RED('◎')} Firing...`,
  SUCCESS:       `${chalk.green('✓')} Direct hit.`,
  PARTIAL:       `${chalk.yellow('⚠')} Grazed the target.`,
  FAILURE:       `${RED('✗')} Shot missed. Recalibrating...`,
  READY:         `${RED('◎')} Scope clear. Awaiting orders.`,

  // Context
  INDEXING:      `${RED('⊕')} Surveying the terrain...`,
  CONTEXT_BUILT: `${RED('◎')} Line of sight established.`,

  // Interactive
  LOCK_ON:       `${RED('◎')} Lock-on mode engaged.`,
  AWAITING:      `${DIM('...')} Awaiting target coordinates.`,
  CONFIRM:       `${RED('⊕')} Confirm shot?`,
  ABORT:         `${DIM('—')} Standing down.`,
  UNDO:          `${DIM('↩')} Rewinding. Shot recalled.`,

  // Kabuto
  KABUTO_START:  `${RED('◎')} Kabuto deployed. Extended range active.`,
  STEP:          (n: number, total: number) => `${RED('⊕')} Shot ${n}/${total}`,
  STAGE_CLEAR:   `${chalk.green('✓')} Stage clear.`,
} as const;

/** Format a file count for display */
export function scopeReport(fileCount: number, dir: string): string {
  return `${RED('◎')} Target acquired: ${BOLD(dir)} (${fileCount} file${fileCount === 1 ? '' : 's'} in scope)`;
}

/** Format a change summary */
export function changeSummary(modified: number, created: number, deleted: number): string {
  const parts: string[] = [];
  if (modified) parts.push(`${modified} modified`);
  if (created) parts.push(`${created} created`);
  if (deleted) parts.push(`${deleted} deleted`);
  return `${RED('◎')} Shot planned: ${parts.join(', ')}`;
}

/** The greeting */
export function banner(): string {
  return `
${RED('  ⊕──◎')}  ${BOLD('sogeki-code')}
${DIM('       aim. shoot. ship.')}
`;
}

/** Error with personality + clarity */
export function error(message: string, hint?: string): string {
  const lines = [`${RED('✗')} ${message}`];
  if (hint) lines.push(`  ${DIM(hint)}`);
  return lines.join('\n');
}
