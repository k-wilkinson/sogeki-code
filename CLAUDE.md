# CLAUDE.md — Project Context for Claude Code

## What is this?

sogeki-code is a precision AI coding agent CLI built with Node.js and TypeScript. It's named after 狙撃 (sogeki, "marksmanship") and uses a sniper/targeting metaphor throughout its UX.

## Project Structure

```
src/
├── cli/              # CLI entry point, commands, and themed output
│   ├── index.ts      # Main entry (Commander.js)
│   ├── commands/     # Individual command handlers
│   └── output/       # Themed terminal output (status.ts is the personality layer)
├── core/
│   ├── scope.ts      # File discovery and targeting
│   ├── aim.ts        # Context building for LLM prompts
│   ├── shoot.ts      # Change generation and filesystem writes
│   └── calibrate.ts  # Error recovery and retry logic
├── providers/        # LLM provider adapters (Anthropic first)
├── context/          # Codebase indexing and retrieval
└── config/           # Configuration management
```

## Key Conventions

- **TypeScript strict mode** — no `any` without documented justification
- **ESM modules** — all imports use `.js` extensions
- **All user-facing output goes through `src/cli/output/status.ts`** — never use raw console.log for status messages. The personality layer is not optional.
- **Sniper vocabulary**: scanning = "locking on", done = "direct hit", error = "shot missed", etc.
- **Tests with Vitest** — test files live in `tests/` mirroring `src/` structure

## Current Phase

Phase 0 — Foundation. The CLI scaffolding is in place. Core engine modules (`scope.ts`, `aim.ts`, `shoot.ts`, `calibrate.ts`) are stubs that need implementation. See `docs/ROADMAP.md` for the full plan.

## Build & Run

```bash
npm install
npm run build        # Build with tsup
npm run dev -- "prompt here"  # Run in dev mode with tsx
npm test             # Run tests with vitest
```

## Brand Colors

- Primary accent: #E24B4A (warm red — "laser sight")
- Dark background: #1a1a1a
- Light text: #f0f0f0
- Muted text: #888888

## Important Files

- `docs/PLANNING.md` — Architecture decisions and design rationale
- `docs/ROADMAP.md` — Phased development plan with task checklists
- `.github/CONTRIBUTING.md` — Contribution guidelines
- `src/cli/output/status.ts` — The personality module (read this first)

## Philosophy

1. Precision over volume — smallest correct change
2. Scope awareness — respect boundaries
3. Trajectory before trigger — show the plan before executing
4. Graceful failure — explain, suggest, retry
5. Personality is not optional — the branding is the product
