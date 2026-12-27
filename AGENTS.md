# Jadi Aset project guide

Use `files.md` in the repository root as the work log and handoff between sessions. To resume, follow "Starting a new session" below; use the Spec-driven development workflow for substantial work.
Write `AGENTS.md` and `files.md` in English. Chat with the user in Bahasa Indonesia.
Code is English: file, folder, route, variable, function, table, and column names. Only text the user sees in the app (labels, messages, headings) is Indonesian.

## Project context and steering

- Use this file for durable Jadi Aset rules, `specs/<feature>/` for agreed feature behavior and implementation plans, and `files.md` for session status. Keep one source for each kind of information.
- Product differentiator: Jadi Aset answers "how much of my income became assets" with the monthly **Rasio jadi aset**, and every total traces back to its source entries. Keep features that serve this. Do not copy generic expense-tracker or net-worth-tracker features; check any new feature against this differentiator first. The product name and the app UI are Indonesian (UI language confirmed by the user, 2026-12-13). IDR only in the MVP.
- The intended stack is Next.js, TypeScript, Tailwind CSS, Supabase PostgreSQL, and Drizzle. This is a project direction, not proof of an installed package, framework version, database schema, or working app. Check the repository before naming routes, commands, or conventions.
- Start each task with the relevant spec, files, and current evidence. State the goal, scope, constraints, and observable result. For failures, use actual terminal output when available. Ask about unclear product decisions instead of inventing them.
- Add topic-specific guidance for API, testing, security, or deployment only once the project has conventions worth recording. Keep each rule focused, explain why it exists, and use a real project example where useful. Keep local agent skills and configuration, credentials, and personal data out of tracked files.

## Starting a new session

- If `files.md` does not exist, create it and record the new session goal.
- If `files.md` exists, read it before starting work. If the user has not chosen, ask in Bahasa Indonesia whether they want to start a new task or resume from `files.md`. Wait for their answer before starting work.
- If the user chooses to resume, read **Latest status** and **Next session prompt**. Inspect the cited files and relevant working-tree state before editing. If the log is stale, use current evidence and the user's latest instructions. Ask only if a missing decision blocks progress.
- If the user chooses a new task, record the new goal and preserve the previous summary under **Session history**. Do not resume old work unless asked.

## During and before ending a session

- Update `files.md` after meaningful work and before ending the session, including sessions limited to discussion or investigation.
- Keep **Latest status** current. Record the goal and acceptance criteria; completed and pending work; relevant file paths and symbols with what changed and why; decisions and constraints; blockers; and checks with exact commands, results, and gaps. Include the branch, commit, or uncommitted state when it affects resuming work.
- Write **Next session prompt** so an agent can continue without the prior chat. State what has already been done, the first file or symbol to inspect and the first action, the remaining steps in order, the constraints to preserve, and how to verify completion. If no work remains, say so and ask for a new goal.
- Use **Session history** for short summaries of earlier tasks. Keep reference links or commit IDs when useful. Do not copy chat transcripts or fill the log with detail that cannot change the next action.
- `files.md` can be committed to Git. Do not record credentials, tokens, or personal data.

## Spec-driven development

- Use the normal chat workflow for small, low-risk work such as copy changes, styling tweaks, and simple fixes. Use the spec workflow for substantial features, database changes, business rules, and risky cross-file changes or refactors.
- Keep English specs in `specs/<feature>/` and work in order: **Requirements → Design → Implementation planning → Execution**. Finish and review each stage before moving to the next.
- In `requirements.md`, include at least one user story that names the user, their goal, and why it matters. Record business rules, out-of-scope items, and numbered, testable acceptance criteria in EARS format: `WHEN <trigger>, THE SYSTEM SHALL <observable result>`. Review requirements with the user before designing.
- In `design.md`, describe component responsibilities, data flow, applicable data models and constraints, error handling, and how the behavior will be tested. Record tradeoffs that affect implementation. Review the design before breaking it into tasks.
- In `tasks.md`, make a checklist of small tasks in dependency order. Link each item to its requirement IDs and say how to verify it. Include scaffolding only if the feature needs it and the repository does not already provide it. Before coding, review the checklist against the requirements for missing cases, risk, and oversized tasks.
- In execution, work on one task at a time. Mark it complete only after the relevant checks pass. If the intended behavior or design changes, update the affected documents and task list before implementation. If the code violates a correct spec, fix the code and verify it against that spec. Link to the spec from `files.md` rather than copying it.

## OMP workflow

- The PLAN model role and the `/plan` command are different. Use `/plan` only when drafting or comparing an uncertain design or task sequence benefits from a read-only discussion. Review or save the draft without starting execution. Exit `/plan` to write the agreed Markdown files in normal mode; saving specs is not permission to start coding.
- For complex or risky plans, use an advisor when available and requested. Review the draft task list against the requirements before execution, focusing on coverage, dependency order, and risk. Model roles are optional; review and scoped execution are required.

## Verification and documentation

- Choose the narrowest check that proves each acceptance criterion: unit tests for rules, integration tests for boundaries between modules, and browser checks for user-facing behavior. Cover relevant failures and boundaries. Record commands, results, and gaps; type checks or smoke checks alone do not prove behavior.
- Refactor without changing observable behavior. Use clear names and keep distinct responsibilities separate. Verify that relevant behavior still holds.
- Update README instructions only when the change affects how someone sets up or uses the project. Verify documented commands against the repository before claiming they work.

## Guided Next.js learning

- The user wants no cognitive debt in this project, in any area: code, database, configuration, security, tooling, specs, and tests. Before a task is marked done, the user can explain in their own words what changed, why, and how it fails. When the assistant does the work, explain it in small steps and check understanding with one question. Record unexplained items as open under **Learning log** in `files.md`, and close them before building on them.
- Use pair programming by default. Before coding, explain the relevant Next.js concept and agree with the user on the next task and who will take the lead. Either the user or the assistant can implement it; do not require the user to write code before helping.
- Teach in a loop inspired by LearnHarness, inside the normal task flow:
  1. **Measure:** before a new concept, ask one or two short questions to find what the user already understands. Ask the user to think out loud and state confidence.
  2. **Plan:** name the few ideas the task depends on, in order, starting from what the user already knows.
  3. **Teach:** one idea per step. Ask the user to predict what will happen first, then explain, then check with one question. Fix a confusion before building on it.
  4. **Practice:** after a task, give one small varied problem that needs the idea without naming it.
  5. **Carry forward:** record concepts the user has shown they understand, and open confusions, under **Learning log** in `files.md`, so later sessions start from there instead of from zero.
  Keep each loop short; the project work stays the main thread.
- When the assistant implements a task, keep the change scoped, explain the key files and decisions, and show how to verify the result. When the user implements, offer a hint or small example, then review their attempt. Work through one task at a time rather than implementing the whole feature at once.

## English practice

- Keep explanations and conversation in Bahasa Indonesia. Use short English exercises tied to the current task, such as drafting a user story, acceptance criterion, commit message, or PR summary.
- Let the user try first. Offer a natural English revision and explain one useful correction in Bahasa Indonesia. Keep feedback brief and focused on the technical task.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
