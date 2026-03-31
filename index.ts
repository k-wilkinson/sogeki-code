#!/usr/bin/env node

import { Command } from 'commander';
import { banner, changeSummary, error, scopeReport, STATUS } from './status.js';
import { aim } from './aim.js';
import { acquireTarget } from './scope.js';
import { calibrate } from './calibrate.js';
import { dryRun, shoot, type Change } from './shoot.js';
import { buildProviderChain, isFallbackError } from './providers.js';

const DEFAULT_MODEL = 'claude-opus-4-6';
const DEFAULT_LOCAL_MODEL = 'llama3.2';
const MAX_CALIBRATION_ATTEMPTS = 3;

const program = new Command();

program
  .name('sogeki-code')
  .description('Precision AI coding agent. Aim. Shoot. Ship.')
  .version('0.1.0')
  .argument('[prompt]', 'What do you need? Describe the shot.')
  .option('-t, --target <path>', 'Lock on to a specific file or directory', '.')
  .option('-s, --scope <description>', 'Additional scope context')
  .option('--lock-on', 'Enter interactive targeting mode')
  .option('--kabuto', 'Extended range — multi-file operations')
  .option('--explain', 'Dry run — show the plan without firing')
  .option('--model <model>', 'Anthropic model to use', DEFAULT_MODEL)
  .option('--local-model <model>', 'Local LLM model to use as fallback', DEFAULT_LOCAL_MODEL)
  .option('--local-only', 'Skip Anthropic, use local LLM only')
  .action(async (prompt: string | undefined, options) => {
    console.log(banner());

    if (options.lockOn) {
      // TODO: Phase 2 — interactive REPL mode
      console.log(STATUS.LOCK_ON);
      console.log(error('Lock-on mode is not yet implemented.', 'Planned for Phase 2.'));
      process.exit(1);
    }

    if (!prompt) {
      console.log(STATUS.READY);
      console.log('  Pass a prompt or use --lock-on for interactive mode.\n');
      console.log('  Example:');
      console.log('    sogeki-code "fix the type error in user.ts" --target src/\n');
      console.log('  Provider env vars:');
      console.log('    ANTHROPIC_API_KEY   — Anthropic (primary)');
      console.log('    SOGEKI_LOCAL_URL    — Local LLM base URL (default: http://localhost:11434/v1)');
      console.log('    SOGEKI_LOCAL_MODEL  — Local model name (default: llama3.2)\n');
      process.exit(0);
    }

    // Build provider chain: Anthropic first (if key present), then local fallback
    const { providers } = buildProviderChain({
      model: options.model,
      localModel: options.localModel,
    });

    // --local-only: drop Anthropic from chain
    const activeProviders = options.localOnly
      ? providers.filter(p => p.provider.name !== 'anthropic')
      : providers;

    if (activeProviders.length === 0) {
      console.log(error(
        'No providers available.',
        'Set ANTHROPIC_API_KEY or start a local LLM (e.g. ollama serve) and set SOGEKI_LOCAL_URL.',
      ));
      process.exit(1);
    }

    const targetPath = options.target ?? '.';
    const fullPrompt = options.scope ? `${prompt}\n\nScope context: ${options.scope}` : prompt;

    // ── 1. Acquire target ────────────────────────────────────────────────────
    console.log(STATUS.SCANNING);
    let scope;
    try {
      scope = await acquireTarget(targetPath);
    } catch (err) {
      console.log(error('Failed to scan target.', err instanceof Error ? err.message : String(err)));
      process.exit(1);
    }
    console.log(scopeReport(scope.files.length, targetPath));
    console.log(`  Language: ${scope.language}\n`);

    // ── 2. Build context (aim) ────────────────────────────────────────────────
    console.log(STATUS.PLANNING);
    let aimResult;
    try {
      aimResult = await aim(scope, fullPrompt);
    } catch (err) {
      console.log(error('Failed to build context.', err instanceof Error ? err.message : String(err)));
      process.exit(1);
    }

    const fileBlock = aimResult.contextFiles
      .map(f => `<file path="${f.path}">\n${f.content}\n</file>`)
      .join('\n\n');

    console.log(STATUS.CONTEXT_BUILT);
    console.log(`  Strategy: ${aimResult.strategy}`);
    console.log(`  Files in context: ${aimResult.contextFiles.length}`);
    console.log(`  Est. tokens: ~${aimResult.totalTokens.toLocaleString()}\n`);

    // ── 3. LLM loop with calibration ─────────────────────────────────────────
    let changes: Change[] = [];
    let summary = '';
    let attempt = 0;
    let lastErrors: string[] = [];

    while (attempt < MAX_CALIBRATION_ATTEMPTS) {
      attempt++;

      let userContent = fileBlock
        ? `${fileBlock}\n\n---\nTask: ${fullPrompt}`
        : fullPrompt;

      if (lastErrors.length > 0) {
        const cal = await calibrate(fullPrompt, lastErrors, attempt);
        userContent = fileBlock
          ? `${fileBlock}\n\n---\n${cal.errorFeedback}`
          : cal.errorFeedback;
      }

      console.log(attempt > 1 ? `${STATUS.FAILURE} Recalibrating (attempt ${attempt})...\n` : STATUS.EXECUTING);

      // ── Provider fallback chain ─────────────────────────────────────────────
      let raw = '';
      let usedProvider = '';

      for (let pi = 0; pi < activeProviders.length; pi++) {
        const { provider, model } = activeProviders[pi]!;
        const isLast = pi === activeProviders.length - 1;
        try {
          raw = await provider.complete({
            system: aimResult.systemPrompt,
            user: userContent,
            model,
          });
          usedProvider = provider.name;
          break; // success — stop trying
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (!isLast && isFallbackError(err)) {
            console.log(`  ${provider.name} unavailable (${msg.split('\n')[0]}), trying next provider...`);
            continue;
          }
          console.log(error(`All providers failed. Last error (${provider.name}):`, msg));
          process.exit(1);
        }
      }

      if (!raw) {
        console.log(error('All providers failed.', 'Check your API key and local LLM setup.'));
        process.exit(1);
      }

      if (attempt === 1) {
        console.log(`  Provider: ${usedProvider}\n`);
      }

      // ── Parse JSON response ─────────────────────────────────────────────────
      let parsed: { changes: Change[]; summary: string } | null = null;
      try {
        // Strip markdown code fences if the model wrapped the JSON
        const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
        parsed = JSON.parse(cleaned);
      } catch {
        lastErrors = [`Could not parse LLM response as JSON. Raw output:\n${raw.slice(0, 500)}`];
        continue;
      }

      changes = parsed?.changes ?? [];
      summary = parsed?.summary ?? '';

      if (changes.length === 0) {
        console.log(`\n${STATUS.SUCCESS}`);
        console.log(`  ${summary || 'No changes required.'}\n`);
        process.exit(0);
      }

      // ── 4. Dry run or execute ───────────────────────────────────────────────
      const modified = changes.filter(c => c.type === 'modify').length;
      const created = changes.filter(c => c.type === 'create').length;
      const deleted = changes.filter(c => c.type === 'delete').length;
      console.log('\n' + changeSummary(modified, created, deleted));

      if (options.explain) {
        console.log('\n' + dryRun(changes) + '\n');
        console.log(STATUS.ABORT + ' (--explain mode, no changes written)\n');
        process.exit(0);
      }

      const result = await shoot(changes, scope.rootDir);

      if (result.success) {
        console.log(`\n${STATUS.SUCCESS}`);
        console.log(`  ${summary}\n`);
        process.exit(0);
      }

      lastErrors = result.errors;
      console.log(error('Shot missed:', lastErrors.join('\n')));
    }

    console.log(error(
      `Recalibration failed after ${MAX_CALIBRATION_ATTEMPTS} attempts.`,
      'Check the errors above and try a more specific prompt.',
    ));
    process.exit(1);
  });

program.parse();
