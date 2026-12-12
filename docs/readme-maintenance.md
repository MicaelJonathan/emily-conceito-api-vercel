# README maintenance

The README is for humans: someone who clones the repository should be able
to run the project by following it. Keep it accurate.

## When to update it
Update `README.md` in the same task whenever a change affects:
- Setup or run steps (how to start, build or stop the project)
- Commands (run, test, migrations, seeds)
- Environment variables (added, removed or renamed)
- Docker services, ports or required tools and versions
- The stack (database, ORM, auth, main libraries)
- A new major feature or area of the API, in one line

## When not to
- Internal details and code conventions: those belong in `docs/`.
- Full endpoint documentation: that belongs in Swagger, when it exists.

## How
- Edit only the affected section and keep it short.
- Write in English.
- Never document something that does not exist in the code yet.
- At the end of the task, tell the user what changed in the README.