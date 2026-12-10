Inspect the selected focus area only. Follow `AGENTS.md` and the specs relevant to that area.

The workflow appends one focus area to this prompt: `desktop`, `web`, `core`, or `mcp`. Use these boundaries:

- `desktop`: `apps/desktop/src/` and directly related desktop tests and Tauri modules.
- `web`: `apps/web/src/` and directly related web tests.
- `core`: `packages/core/src/` and directly related tests or integrations in `apps/desktop/` and `apps/web/`. When a shared behavior is affected, inspect and cover both platforms as required by `AGENTS.md`.
- `mcp`: `packages/mcp/src/` and directly related MCP tests.

Treat the selected area as a strict boundary. Do not scan unrelated directories or inspect more than eight implementation/test files. Read only directly relevant specs. Identify one concrete bug with evidence and its likely root cause before editing. Implement the smallest safe fix and add or update a regression test when appropriate. Dependencies are installed before this prompt runs. During implementation, run focused checks for changed files: lint changed TypeScript files, run directly related unit tests, and run the relevant package typecheck when changing production TypeScript. Fix failures and rerun affected checks before finishing. Do not run the full `pnpm check`; the workflow runs it as an independent final gate. Do not install dependencies or claim checks passed unless you actually ran them. Review the final diff for stale variables or imports and obvious lint or type errors. Do not fix speculative issues or include generated build/schema artifacts. If you find no evidence-backed bug within the selected area, leave the repository unchanged. Do not commit or push.
