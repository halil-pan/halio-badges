# Configuration

The schema version is `1`. Use `assets/runtime/src/core.mjs` for validation and defaults; use `assets/runtime/src/template.mjs` for the updater. The generator contains the complete accepted field set.

```json
{
  "version": 1,
  "signature": { "name": "HL", "message": "open source", "url": "https://github.com/your-name" },
  "github": { "repository": "owner/repo", "branch": "main", "workflow": "ci.yml", "workflowName": "CI" },
  "npm": { "package": "your-package", "tag": "latest", "label": "npm" },
  "license": { "text": "MIT", "url": "" },
  "extra": [{ "id": "docs", "label": "docs", "value": "guide", "url": "https://example.com" }],
  "outputDir": ".badges",
  "assetBaseUrl": "",
  "markdownStyle": "github"
}
```

- Empty `npm.package` hides npm; empty `license.text` hides the license. Signature and GitHub status remain available. Labels and values support Unicode and XML escaping; values are limited to keep badges usable.
- `assetBaseUrl` defaults to the configured GitHub repository, branch and output directory. A custom value must be HTTPS. Images are hosted in the consumer repository, not in a centralized mutable service.
- `markdownStyle: "github"` follows GitHub's selected theme. `"picture"` follows browser/OS `prefers-color-scheme` for other Markdown renderers. Not every Markdown host supports either mechanism.
- `palette.light` and `palette.dark` may override `accent`, `ink`, `subtle`, and `onAccent` with `#RRGGBB`. Preserve contrast when changing the accent or text colors together.
- The selected branch must contain the generated runtime and configuration. `workflow_run` and scheduled triggers require the updater on the default branch. Most projects should select that default branch for both hosting and status.
- Workflow status is read from the latest run on that branch, not the latest successful run. Failed, timed-out, cancelled, running, queued, skipped and unknown results remain distinct. Failures use red, warnings amber, unavailable gray; they never silently become passing.
- GitHub 404 may mean a missing workflow/repository or insufficient access. npm 404 displays `not published`. Rate limits and network failures display `unavailable`. Public browser previews use unauthenticated API quotas. Node can use an environment token; the web editor does not collect tokens.
- A protected branch that blocks bot commits needs a repository-approved update route. Surface that constraint instead of weakening protection. GitHub image caching and Actions scheduling can delay visible refreshes; six-hour npm polling is not instant publication tracking.
- The updater commits only `outputDir` with `[skip ci]`, so it does not recursively launch the monitored pipeline. Existing workflows that react to every push can additionally ignore the badge directory.

Manual use, Skill use, and the editor share these same defaults, renderer and workflow builder. Do not hand-draw a separate approximation of the badges.
