# AI session workflow

Use `files.md` in the repository root as the work log and handoff between sessions.
Write `AGENTS.md` and `files.md` in English. Chat with the user in Bahasa Indonesia.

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

- For substantial features, changes to business rules, or risky changes that span multiple files, work in `specs/<feature>/` in this order: `requirements.md`, `design.md`, `tasks.md`, then implementation. Use English for specs. Small, low-risk changes do not need three spec files.
- In `requirements.md`, include at least one user story that names the user, their goal, and why it matters. Record business rules, out-of-scope items, and testable acceptance criteria in EARS format: `WHEN <trigger>, THE SYSTEM SHALL <observable result>`. Review requirements with the user before designing.
- In `design.md`, explain the responsibilities, data flow, technical choices, and verification approach. In `tasks.md`, map small, verifiable tasks to the requirements they cover. Review the design and task list with the user before implementation.
- Work through one task at a time. Mark it complete only after verifying its acceptance criteria. If intended behavior changes, update the spec first. If the implementation violates a correct spec, fix the implementation and verify it against the spec. Link to spec files from `files.md` instead of copying them.

## Guided Next.js learning

- Default to coaching for implementation: explain the relevant Next.js concept in the context of the current task, show where it applies, and give the user one concrete step to try. Start with a hint or a small example rather than the finished feature.
- Let the user write the implementation by default. Review their attempt, explain what works or needs fixing, and suggest a focused check. If the user delegates implementation, limit edits to the task they delegated and explain the main decision afterward.

## English practice

- Keep explanations and conversation in Bahasa Indonesia. Use short English exercises tied to the current task, such as drafting a user story, acceptance criterion, commit message, or PR summary.
- Let the user try first. Offer a natural English revision and explain one useful correction in Bahasa Indonesia. Keep feedback brief and focused on the technical task.
