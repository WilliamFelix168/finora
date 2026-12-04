# AI session workflow

Use `files.md` in the repository root as the work log and handoff between sessions.
Write `AGENTS.md` and `files.md` in English. Chat with the user in Bahasa Indonesia.

## Starting a new session

- If `files.md` does not exist, create it and record the new session goal.
- If `files.md` exists, read it before starting work. If the user has not chosen, ask in Bahasa Indonesia whether they want to start a new task or resume from `files.md`. Wait for their answer before starting work.
- If the user chooses to resume, review the latest status and follow the **Next session prompt**. The user's latest instructions take precedence over the log.
- If the user chooses a new task, record the new goal and preserve the previous summary under **Session history**. Do not resume old work unless asked.

## During and before ending a session

- Update `files.md` after meaningful work and before ending the session, including sessions limited to discussion or investigation.
- Record the goal, decisions, changed files, checks actually run and their results, and any remaining work or blockers.
- Update the **Next session prompt** with the starting point, first action, and constraints. If nothing remains, say so and ask for a new goal.
- `files.md` can be committed to Git. Do not record credentials, tokens, or personal data.
