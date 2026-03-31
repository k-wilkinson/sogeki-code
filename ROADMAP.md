# sogeki-code — Roadmap

> "The sniper waits. The sniper aims. The sniper never rushes the shot."

This roadmap is organized into phases. Each phase has a clear deliverable and a definition of "direct hit" (done).

---

## Phase 0: Foundation — *"Assembling the Kabuto"*

**Goal:** Scaffolding, toolchain, and the most basic end-to-end flow.

### Tasks

- [ ] Initialize Node.js + TypeScript project with strict tsconfig
- [ ] Set up build toolchain (tsup or esbuild for fast builds)
- [ ] Set up ESLint + Prettier with project conventions
- [ ] Set up Vitest for testing
- [ ] Create CLI entry point with Commander.js
  - [ ] `sogeki-code <prompt>` — accepts a string
  - [ ] `sogeki-code --version` / `--help`
  - [ ] `sogeki-code --init` — writes config to `~/.sogeki/config.json`
- [ ] Implement basic provider adapter for Anthropic (Claude)
  - [ ] API key configuration
  - [ ] Simple chat completion (non-streaming)
  - [ ] Streaming support
- [ ] Implement themed output module (`src/cli/output/`)
  - [ ] Status messages with sogeki vocabulary
  - [ ] Spinner/progress indicators
  - [ ] Diff display (colorized)
- [ ] Basic file read: read a single target file, send to LLM, print response
- [ ] Write first test: CLI parses arguments correctly

**Direct hit:** `npx sogeki-code "explain this file" --target src/index.ts` sends the file to Claude and prints a themed response in the terminal.

**Estimated effort:** 1-2 weeks

---

## Phase 1: Core Engine — *"Learning to aim"*

**Goal:** The targeting and scoping system that makes sogeki-code precise.

### Tasks

- [ ] File discovery system
  - [ ] Recursive directory scanning
  - [ ] .gitignore-aware filtering
  - [ ] Glob pattern support for `--target`
- [ ] Dependency graph builder
  - [ ] JS/TS import resolution
  - [ ] Identify direct dependencies of target files
  - [ ] Identify consumers of target file exports
- [ ] Context builder (`src/core/aim.ts`)
  - [ ] Narrow aim: target file + direct imports
  - [ ] Token counting and context budget management
  - [ ] Convention detection (indentation, naming patterns, file structure)
- [ ] Change application (`src/core/shoot.ts`)
  - [ ] Parse LLM response for code changes
  - [ ] Apply diffs to filesystem
  - [ ] Atomic writes with rollback support
- [ ] Quick shot end-to-end flow
  - [ ] Scan → Aim → Prompt LLM → Apply changes → Report status

**Direct hit:** `sogeki-code "add input validation to the signup handler" --target src/routes/auth.ts` correctly modifies the file with validation logic and reports "Direct hit."

**Estimated effort:** 2-3 weeks

---

## Phase 2: Lock-On Mode — *"The scope clears"*

**Goal:** Interactive mode where the user guides the targeting in real-time.

### Tasks

- [ ] Interactive session with Ink (React for CLI)
  - [ ] REPL-style input loop
  - [ ] Persistent context across the session
  - [ ] Conversation history management
- [ ] Trajectory preview
  - [ ] Before applying changes, show a plan:
    - Files to be modified
    - Type of changes (add, modify, delete)
    - Confidence indicator
  - [ ] User confirms or adjusts before execution
- [ ] Multi-turn refinement
  - [ ] After a shot, user can say "adjust" to tweak the result
  - [ ] Context from previous shots carries forward
- [ ] Undo support
  - [ ] Git stash-based rollback
  - [ ] `undo` command in interactive mode

**Direct hit:** A developer can enter lock-on mode, have a multi-turn conversation about refactoring a module, preview each change before it's applied, and undo if needed.

**Estimated effort:** 2-3 weeks

---

## Phase 3: Kabuto Mode — *"Extended range"*

**Goal:** Multi-file, multi-step operations that require planning and staged execution.

### Tasks

- [ ] Operation planner
  - [ ] Break complex requests into ordered steps
  - [ ] Identify file dependencies between steps
  - [ ] Estimate total scope of changes
- [ ] Staged execution
  - [ ] Execute steps sequentially
  - [ ] Validate after each step (typecheck, lint)
  - [ ] Pause and report if a step fails
- [ ] Calibration system (`src/core/calibrate.ts`)
  - [ ] Capture validation errors
  - [ ] Feed errors back to LLM with context
  - [ ] Retry with corrections (max 3 attempts)
- [ ] Wide aim context
  - [ ] Include full dependency subgraph
  - [ ] Summarize large files instead of including full content
  - [ ] Smart context windowing for very large codebases

**Direct hit:** `sogeki-code --kabuto "convert the REST API to GraphQL"` produces a multi-step plan, executes it with validation between steps, and handles errors gracefully.

**Estimated effort:** 3-4 weeks

---

## Phase 4: Multi-Provider & Polish — *"Any ammunition fits"*

**Goal:** Support multiple LLM providers and polish the developer experience.

### Tasks

- [ ] Provider adapters
  - [ ] OpenAI (GPT-4o, o1, o3)
  - [ ] Local models via Ollama
  - [ ] Custom OpenAI-compatible endpoints
  - [ ] Provider auto-detection from environment
- [ ] Configuration improvements
  - [ ] Per-project config (`.sogeki/config.json` in project root)
  - [ ] Provider preference per project
  - [ ] Custom status messages / personality overrides (just kidding — personality is not optional)
- [ ] Performance
  - [ ] Parallel file reading
  - [ ] Cached dependency graphs
  - [ ] Streaming output for long operations
- [ ] Developer experience
  - [ ] `sogeki-code --explain` — explain what it would do without doing it (dry run)
  - [ ] `sogeki-code --diff` — output as a git-compatible patch
  - [ ] Shell completions (bash, zsh, fish)
  - [ ] `--quiet` mode for CI/scripting (output only the diff)

**Direct hit:** sogeki-code works with at least 3 LLM providers, has shell completions, and supports dry-run mode.

**Estimated effort:** 2-3 weeks

---

## Phase 5: Codebase Indexing — *"The sniper knows the terrain"*

**Goal:** Persistent codebase index for faster, smarter targeting on large projects.

### Tasks

- [ ] Index builder (`sogeki-code --calibrate`)
  - [ ] File hash tracking for change detection
  - [ ] AST summary extraction per file
  - [ ] Export/import graph serialization
- [ ] Semantic search (optional, requires embedding model)
  - [ ] File-level embeddings
  - [ ] Symbol-level embeddings
  - [ ] "Find related code" for better context building
- [ ] Index storage
  - [ ] `.sogeki/` directory at project root
  - [ ] Auto-add to `.gitignore`
  - [ ] Incremental updates (only re-index changed files)
- [ ] Smart context selection
  - [ ] Use index to select most relevant files for any prompt
  - [ ] Fall back to on-the-fly scanning if index is stale

**Direct hit:** On a 10,000+ file codebase, sogeki-code selects relevant context in under 2 seconds using the index.

**Estimated effort:** 3-4 weeks

---

## Phase 6: Language Expansion — *"Every island, every shore"*

**Goal:** First-class support beyond JavaScript/TypeScript.

### Tasks

- [ ] Language-agnostic file discovery (already mostly done)
- [ ] Language-specific AST parsing via tree-sitter
  - [ ] Python
  - [ ] Go
  - [ ] Rust
  - [ ] Java / Kotlin
- [ ] Language-specific convention detection
- [ ] Language-specific validation (type checking, compilation)
- [ ] Test runner integration per language

**Direct hit:** sogeki-code works on a Python or Go project with the same precision as TypeScript.

**Estimated effort:** Ongoing

---

## Future Considerations

These are ideas, not commitments. The sniper doesn't promise shots before acquiring the target.

- **MCP server integration** — sogeki-code as an MCP tool that other agents can call
- **Editor extensions** — VS Code / JetBrains integration via sogeki-code CLI
- **Team calibration** — shared codebase conventions across a team
- **Mission logs** — persistent history of all operations for audit/replay
- **Sogeki network** — community-contributed "ammunition" (prompt templates for common operations)

---

## Version Targets

| Version | Phase | Milestone |
|---|---|---|
| 0.1.0 | Phase 0 | CLI scaffolding, basic single-file read + LLM response |
| 0.2.0 | Phase 1 | Core targeting, scoping, and change application |
| 0.3.0 | Phase 2 | Interactive lock-on mode |
| 0.5.0 | Phase 3 | Kabuto multi-file operations |
| 0.8.0 | Phase 4 | Multi-provider, polish, dry-run |
| 0.9.0 | Phase 5 | Codebase indexing |
| 1.0.0 | Phase 6 | Multi-language, production-ready |
