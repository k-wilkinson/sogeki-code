/**
 * aim.ts — Context Analysis
 *
 * Builds the LLM prompt context from scoped files.
 * This is where precision comes from — a focused context window
 * with only what the model needs to see.
 */

import { readFile } from 'node:fs/promises';
import type { ScopeResult } from './scope.js';

export interface AimResult {
  systemPrompt: string;
  contextFiles: { path: string; content: string }[];
  totalTokens: number;
  strategy: 'narrow' | 'wide' | 'kabuto';
}

const SYSTEM_PROMPT_BASE = `You are sogeki-code, a precision AI coding agent. Your role is to make the smallest correct change to accomplish the task.

Principles:
- Precision over volume. Change only what is necessary.
- Respect the existing code style, conventions, and structure.
- Never introduce new dependencies unless explicitly asked.
- Prefer modifying existing patterns over introducing new abstractions.

You will be given files from the codebase and a task. Respond ONLY with a valid JSON object in this exact format — no markdown, no explanation, no surrounding text:

{
  "changes": [
    { "path": "relative/path.ts", "type": "modify", "search": "exact existing text to replace", "replace": "new text" },
    { "path": "relative/path.ts", "type": "create", "content": "full file content" },
    { "path": "relative/path.ts", "type": "delete" }
  ],
  "summary": "One sentence describing what was changed and why."
}

Rules for changes:
- For "modify": "search" must be the exact, verbatim text in the file (including whitespace). "replace" is what it becomes.
- For "create": "content" is the full file content.
- For "delete": no additional fields needed.
- Use relative paths from the project root.
- If no changes are needed, return { "changes": [], "summary": "No changes required." }`;

/** Rough token estimate: 1 token ≈ 4 chars */
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/** Score a file's relevance to the prompt (higher = more relevant). */
function scoreRelevance(relativePath: string, content: string, prompt: string): number {
  const promptWords = prompt.toLowerCase().split(/\W+/).filter(w => w.length > 3);
  const pathLower = relativePath.toLowerCase();
  const contentLower = content.toLowerCase();

  let score = 0;
  for (const word of promptWords) {
    if (pathLower.includes(word)) score += 3;
    const matches = contentLower.split(word).length - 1;
    score += Math.min(matches, 5);
  }
  return score;
}

/**
 * Build a focused context for the LLM from the scoped files.
 */
export async function aim(
  scope: ScopeResult,
  userPrompt: string,
  maxTokens = 80_000,
): Promise<AimResult> {
  // Reserve space for system prompt + user prompt + response
  const overhead = estimateTokens(SYSTEM_PROMPT_BASE) + estimateTokens(userPrompt) + 4_000;
  const fileTokenBudget = maxTokens - overhead;

  // Read all files and score by relevance
  const scored: { entry: (typeof scope.files)[number]; content: string; tokens: number; score: number }[] = [];

  await Promise.all(
    scope.files.map(async entry => {
      try {
        const content = await readFile(entry.path, 'utf8');
        const tokens = estimateTokens(content);
        const score = scoreRelevance(entry.relativePath, content, userPrompt);
        scored.push({ entry, content, tokens, score });
      } catch {
        // Skip unreadable files
      }
    }),
  );

  // Sort: high relevance first, then small files (more context per token)
  scored.sort((a, b) => b.score - a.score || a.tokens - b.tokens);

  // Greedily fill token budget
  const contextFiles: { path: string; content: string }[] = [];
  let used = 0;

  for (const item of scored) {
    if (used + item.tokens > fileTokenBudget) continue;
    contextFiles.push({ path: item.entry.relativePath, content: item.content });
    used += item.tokens;
  }

  const strategy: AimResult['strategy'] =
    contextFiles.length === 0
      ? 'narrow'
      : contextFiles.length < 5
        ? 'narrow'
        : contextFiles.length < 20
          ? 'wide'
          : 'kabuto';

  const totalTokens = overhead + used;

  return {
    systemPrompt: SYSTEM_PROMPT_BASE,
    contextFiles,
    totalTokens,
    strategy,
  };
}
