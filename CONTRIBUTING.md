# Contributing to Toolion Tools

Thanks for taking the time to contribute.

## Adding or improving a tool

- One folder per tool under `tools/<name>/`, with an `index.html` entry point.
- Reference shared helpers with relative paths (`../../assets/theme.js`, `../../assets/i18n.js`).
- Keep it dependency-free. If a tool needs a library, vendor the file inside the tool folder.
- Process user data **locally**. Do not add network calls that send user content anywhere.
- Add the tool to the landing page (`index.html`) in the matching category.

## Style

- 2-space indent, no trailing whitespace.
- Keep UI strings in the `i18n` dictionary (English + Simplified Chinese).
- Prefer `const` / `let`; avoid globals other than the documented `window.I18n` / `window.ToolionTheme`.

## Reporting bugs

Open an issue with the tool path (e.g. `tools/pdf-merge-split/`), browser and version,
and the smallest reproduction you can manage.

## Security

If you find a security issue — especially anything that could leak locally processed
user data — please **do not** open a public issue. Contact the maintainers privately
first, and give us a reasonable window to fix it before disclosure.

## Licence

By contributing you agree that your work is released under the MIT licence (see `LICENSE`).
