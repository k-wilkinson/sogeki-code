# Contributing to sogeki-code

Welcome, sniper. Every marksman starts somewhere.

## The One Rule

**Every shot must land.** PRs should be focused, tested, and precise. If your change touches 40 files and rewrites the config system "while you were in there," that's not a contribution — that's collateral damage.

## Getting Started

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/sogeki-code.git
cd sogeki-code

# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test

# Run the CLI locally
npm run dev -- "your prompt here"
```

## Development Workflow

1. **Lock on** — Pick an issue or create one describing what you want to change
2. **Aim** — Create a branch: `git checkout -b feat/your-feature` or `fix/your-fix`
3. **Shoot** — Make your changes. Keep commits focused.
4. **Verify** — Run `npm test` and `npm run lint`. All green.
5. **Fire** — Open a PR with a clear description of what changed and why.

## Branch Naming

- `feat/` — New features
- `fix/` — Bug fixes
- `refactor/` — Code improvement without behavior change
- `docs/` — Documentation only
- `chore/` — Build, tooling, dependencies

## Commit Messages

Keep them short and clear. Format: `type: description`

```
feat: add --scope flag for directory targeting
fix: correct token counting for multi-byte characters
docs: add examples for kabuto mode
```

## Code Style

- TypeScript strict mode — no `any` unless absolutely necessary (and documented why)
- Prettier handles formatting — don't fight it
- ESLint handles linting — don't disable rules without a comment explaining why
- Tests for all new functionality — aim for the behavior, not the implementation

## Adding a New Provider

If you want to add support for a new LLM provider:

1. Create `src/providers/your-provider.ts`
2. Implement the `LLMProvider` interface
3. Add it to the provider registry in `src/providers/index.ts`
4. Add configuration handling in `src/config/`
5. Add a test that verifies the adapter handles responses correctly
6. Document it in the README

## Personality Guidelines

When adding new status messages or CLI output:

- Use the targeting/sniper vocabulary (see `src/cli/output/status.ts`)
- Keep it fun but never at the expense of clarity
- If a message would confuse someone who hasn't seen One Piece, add a plain-language fallback
- The personality is confident, not arrogant — sogeki-code helps, it doesn't lecture

## Questions?

Open an issue or start a discussion. No question is too basic — even the King of Snipers had to learn sometime.

The sniper island is in your heart. And also in the Issues tab.
