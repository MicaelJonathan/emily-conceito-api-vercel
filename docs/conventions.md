# Conventions

## Language
- Code, comments, variable and file names, commit messages, docs: English.
- User-facing text returned by the API (error messages, etc.): pt-BR.

## Error messages
- The API uses an exception filter.
- Its user-facing messages come from a single errors file, imported
  wherever needed, so text is never rewritten across the code.
- Never hardcode user-facing strings in controllers or services.