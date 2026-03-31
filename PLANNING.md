# sogeki-code — Planning Document

## Vision

sogeki-code is a terminal-native AI coding agent built around the principle of precision. Where existing tools offer broad, conversational interfaces, sogeki-code is opinionated about its workflow: **aim, shoot, ship**. Every interaction follows a deliberate cycle of understanding the target, planning the shot, and executing with minimal collateral impact.

The personality layer — drawn from the spirit of a confident marksman who is definitely, absolutely, a separate person from any cowardly long-nosed individual — is not cosmetic. It shapes the UX. Status messages, error handling, and interactive flows all use the vocabulary of targeting and precision, creating a CLI that feels distinctive and intentional rather than generic.

---

## Core Design Principles

### 1. Precision over volume

sogeki-code should make the smallest correct change. If the user asks to fix a bug, it fixes the bug — it doesn't also refactor the surrounding code, add comments, or "improve" things that weren't asked about. Every token of output is aimed.

### 2. Scope awareness

Before any operation, sogeki-code builds a mental model of the codebase. It understands file relationships, import graphs, test coverage, and conventions. The `--scope` and `--target` flags aren't just filters — they define the blast radius, and sogeki-code respects boundaries.

### 3. Trajectory before trigger

In lock-on mode, sogeki-code always shows its plan before executing. The user sees exactly which files will be touched, what kind of changes are planned, and an estimated confidence level. No surprises.

### 4. Graceful failure

Missed shots happen. When they do, sogeki-code recalibrates — it explains what went wrong, suggests a corrected approach, and asks before retrying. It never silently produces broken code and walks away.

### 5. Provider agnostic

sogeki-code is not married to any single LLM. The provider layer is an adapter pattern — swap between Anthropic, OpenAI, local models, or anything with a compatible API. The sniper is the tool, not the ammunition.

---

## Technical Architecture

### CLI Layer (`src/cli/`)

**Framework:** Commander.js or oclif for argument parsing, Ink (React for CLI) for interactive mode.

**Entry points:**

| Command | Description | Priority |
|---|---|---|
| `sogeki-code <prompt>` | Quick shot — single natural language task | P0 |
| `sogeki-code --target <path>` | Scope to specific files/dirs | P0 |
| `sogeki-code --lock-on` | Interactive targeting session | P1 |
| `sogeki-code --kabuto` | Multi-file extended operations | P1 |
| `sogeki-code --init` | First-run configuration wizard | P0 |
| `sogeki-code --calibrate` | Re-index codebase context | P2 |

**Output theming:** All terminal output goes through a themed renderer that maps generic statuses to sogeki vocabulary. This is centralized in `src/cli/output/` so the personality is consistent but easily adjustable.

```typescript
// src/cli/output/status.ts
export const STATUS = {
  SCANNING:     '⊕ Locking on...',
  ACQUIRED:     '◎ Target acquired',
  PLANNING:     '⊕ Calculating trajectory...',
  EXECUTING:    '◎ Firing...',
  SUCCESS:      '✓ Direct hit.',
  PARTIAL:      '⚠ Grazed the target.',
  FAILURE:      '✗ Shot missed. Recalibrating...',
  READY:        '◎ Scope clear. Awaiting orders.',
} as const;
```

### Core Engine (`src/core/`)

**scope.ts — Target acquisition**

Responsible for understanding what files are in play. Uses a combination of:
- Glob patterns for explicit targeting
- Import/dependency graph traversal for implicit scope expansion
- `.gitignore`-aware file discovery
- Language-specific AST parsing for symbol-level targeting

```typescript
interface ScopeResult {
  files: FileEntry[];        // Files in scope
  graph: DependencyGraph;    // How they relate
  conventions: Convention[]; // Detected patterns (naming, structure, style)
  language: Language;        // Primary language detected
}
```

**aim.ts — Context analysis**

Builds the prompt context from the scoped files. This is where sogeki-code's precision comes from — it constructs a focused context window that includes only what the LLM needs to see, not the entire codebase.

Strategies:
- **Narrow aim:** For single-file fixes, include the target file + direct imports + relevant test file
- **Wide aim:** For refactors, include the dependency subgraph + all consumers of changed exports
- **Kabuto aim:** For cross-cutting changes, build a staged plan with multiple focused contexts

**shoot.ts — Change execution**

Takes the LLM's response and applies it to the filesystem. Handles:
- Diff generation and preview
- Atomic file writes (write to temp, validate, then move)
- Rollback on failure (git stash or manual backup)
- Post-shot validation (typecheck, lint, test if configured)

**calibrate.ts — Error recovery**

When a shot misses (typecheck fails, tests break, lint errors), calibrate.ts:
1. Captures the error output
2. Feeds it back to the LLM with the original context
3. Requests a corrected change
4. Retries up to a configurable limit (default: 3 attempts)

### Provider Layer (`src/providers/`)

```typescript
interface LLMProvider {
  name: string;
  chat(messages: Message[], options: ChatOptions): AsyncIterableIterator<string>;
  supportsStreaming: boolean;
  maxContextTokens: number;
}
```

**Planned providers:**
- Anthropic (Claude) — primary, recommended
- OpenAI (GPT-4o, o1)
- Local (Ollama, llama.cpp)
- Custom endpoint (any OpenAI-compatible API)

### Context Layer (`src/context/`)

Handles codebase indexing and retrieval. Two modes:

**On-the-fly (default):** Reads and parses files at invocation time. Fast for small-to-medium projects, no persistent state.

**Indexed (opt-in via `--calibrate`):** Builds a persistent index with:
- File hashes for change detection
- AST summaries per file
- Embedding vectors for semantic search (requires an embedding model)
- Dependency graph cache

Index stored in `.sogeki/` at the project root (gitignored by default).

---

## Key Design Decisions

### Decision 1: Node.js + TypeScript

**Why:** The target audience is developers, many of whom work in JS/TS ecosystems. Node.js gives us npm distribution, cross-platform support, and a rich ecosystem for CLI tooling (Commander, Ink, chalk). TypeScript ensures the codebase itself is a good example of typed, precise code.

**Alternative considered:** Rust — faster, single binary. Rejected for v1 because development velocity matters more than runtime performance for a tool that spends most of its time waiting on LLM API calls.

### Decision 2: No daemon / no background process

sogeki-code is invoked, does its job, and exits. It does not run a persistent server, watch files, or maintain a long-lived process. This keeps it simple, predictable, and composable with other tools.

**Exception:** The `--lock-on` interactive mode keeps a session alive, but it's a foreground process the user explicitly started.

### Decision 3: Git-aware by default

sogeki-code assumes it's running inside a git repository. It uses git for:
- Determining project root
- Respecting .gitignore
- Creating automatic stash points before destructive operations
- Showing clean diffs of changes

Non-git projects are supported but lose these safety features.

### Decision 4: Personality is not optional

The sogeki branding isn't a theme you can disable. It's part of the tool's identity. Status messages, error outputs, and interactive prompts all use the targeting vocabulary. This is a deliberate choice — it makes the tool memorable and gives it character in a crowded space of generic "AI coding assistant" CLIs.

That said, the personality should never get in the way of clarity. "Shot missed" is immediately understandable. If a status message would be confusing without context, it gets a plain-language subtitle.

---

## Security Considerations

- API keys are stored in environment variables or a local config file (`~/.sogeki/config.json`), never logged or transmitted beyond the configured provider
- File writes are always preceded by a preview step in lock-on mode
- No telemetry by default — opt-in analytics only, if ever
- sogeki-code never executes generated code automatically unless explicitly told to (e.g., running tests for validation)

---

## Success Metrics

For v1.0, sogeki-code succeeds if:

1. A developer can install it in under 60 seconds
2. A "quick shot" single-file fix completes in under 10 seconds (excluding LLM latency)
3. Multi-file operations correctly identify all files that need changes 90%+ of the time
4. The personality makes at least one user smile

---

## References

- [Commander.js](https://github.com/tj/commander.js) — CLI framework
- [Ink](https://github.com/vadimdemedes/ink) — React for interactive CLIs
- [Tree-sitter](https://tree-sitter.github.io/) — AST parsing (via node bindings)
- [tiktoken](https://github.com/openai/tiktoken) — Token counting for context management
