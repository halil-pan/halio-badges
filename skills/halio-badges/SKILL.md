---
name: halio-badges
description: Generate or update ocean-blue, logo-free README badges with automatic GitHub Actions status, npm versions and light/dark themes. Use for installing Halio badges in a repository or editing an existing Halio configuration.
---

# Halio badges

Use the bundled generator so Agent output matches the manual template and web editor. The approved style is the **潮线** capsule: text-only signature, ocean blue by day, light blue by night. Preserve this style unless the user requests a change.

## Gather the configuration

Inspect the target repository's existing `.halio/config.json`, Git remote/default branch, `package.json`, and workflow files. Reuse explicit choices from the conversation. Ask only for missing or ambiguous items:

- GitHub `owner/repo`, branch, workflow filename, and its top-level `name`. If several pipelines exist, ask which one to display.
- npm package and dist-tag. Check whether the inferred package is published; a private/unpublished package is not a reason to invent a version. Ask whether to hide npm or use another package.
- Signature name and message. Keep an existing signature; for a new project ask if the user's preferred wording is unknown.
- Any extra static badges or changes to the palette/links.

The workflow **name** controls the update trigger; its **filename** controls the API lookup. Both must identify the same pipeline. Read [configuration.md](references/configuration.md) for fields and supported behavior when preparing or editing the JSON.

## Generate

`<skill-dir>` is the directory containing this file. The command is self-contained and requires Node.js 22+:

```sh
node <skill-dir>/scripts/halio.mjs init --project /absolute/target/repo --config /absolute/approved-config.json
```

`init` preserves existing files and reports conflicts. For a project already using Halio, edit `.halio/config.json` and run:

```sh
node <skill-dir>/scripts/halio.mjs validate --config /absolute/target/repo/.halio/config.json
node <skill-dir>/scripts/halio.mjs generate --config /absolute/target/repo/.halio/config.json
```

Use `--offline` for a deliberate offline preview. Dynamic values then read `unavailable`; retain that distinction in the handoff. The renderer reads `GITHUB_TOKEN`/`GH_TOKEN` from the environment when available; configuration and output contain no token.

When `github.workflowName` or `github.branch` changes, regenerate `.github/workflows/halio-badges.yml` with `updateWorkflow(config)` from the bundled `src/template.mjs`, preserving unrelated workflow files. The updater checks out the configured branch, not an untrusted workflow-run commit.

## Verify and hand off

Confirm both theme directories contain the generated SVGs, paste or offer the generated README markup, and explain the data sources. GitHub theme switching uses `#gh-light-mode-only` / `#gh-dark-mode-only`; portable `picture` markup follows the browser's color preference.

The consumer must commit the files and enable Actions on the default branch. The updater listens to the selected pipeline and checks npm every six hours; it can also run manually. Its write permission covers generated assets. See [configuration.md](references/configuration.md) for protected branches and API failure behavior.

Report generated, committed, pushed and deployed separately. Commit, create repositories or publish only within the user's current authorization. Installing this Skill grants no publishing authority.
