#!/usr/bin/env node

import { Command } from 'commander';
import { banner, STATUS, error } from './output/status.js';

const program = new Command();

program
  .name('sogeki-code')
  .description('Precision AI coding agent. Aim. Shoot. Ship.')
  .version('0.1.0')
  .argument('[prompt]', 'What do you need? Describe the shot.')
  .option('-t, --target <path>', 'Lock on to a specific file or directory')
  .option('-s, --scope <description>', 'Define the scope of changes')
  .option('--lock-on', 'Enter interactive targeting mode')
  .option('--kabuto', 'Extended range — multi-file operations')
  .option('--init', 'First-run configuration')
  .option('--explain', 'Dry run — show the plan without firing')
  .action(async (prompt, options) => {
    console.log(banner());

    if (options.init) {
      // TODO: Phase 0 — configuration wizard
      console.log(STATUS.READY);
      console.log('  Run sogeki-code --init to configure your API key and preferences.\n');
      return;
    }

    if (!prompt && !options.lockOn) {
      console.log(STATUS.READY);
      console.log('  Pass a prompt or use --lock-on for interactive mode.\n');
      console.log('  Example:');
      console.log('    sogeki-code "fix the type error in user.ts" --target src/\n');
      return;
    }

    if (options.lockOn) {
      // TODO: Phase 2 — interactive mode
      console.log(STATUS.LOCK_ON);
      console.log(error(
        'Lock-on mode is not yet implemented.',
        'This feature is planned for Phase 2. See docs/ROADMAP.md.'
      ));
      return;
    }

    if (options.kabuto) {
      // TODO: Phase 3 — multi-file operations
      console.log(STATUS.KABUTO_START);
      console.log(error(
        'Kabuto mode is not yet implemented.',
        'This feature is planned for Phase 3. See docs/ROADMAP.md.'
      ));
      return;
    }

    // Quick shot flow
    const target = options.target || '.';
    console.log(STATUS.SCANNING);

    // TODO: Phase 1 — actual implementation
    // 1. Scan target for files
    // 2. Build context (aim.ts)
    // 3. Send to LLM provider
    // 4. Apply changes (shoot.ts)
    // 5. Report results

    console.log(`  Target: ${target}`);
    console.log(`  Prompt: "${prompt}"`);
    if (options.scope) console.log(`  Scope: ${options.scope}`);
    console.log('');
    console.log(error(
      'Core engine is not yet implemented.',
      'This is the Phase 0 scaffold. The sniper is still assembling the Kabuto.'
    ));
  });

program.parse();
