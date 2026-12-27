<h1 align="center">
  <br>
    <img src="https://github.com/PKief/changelog-machine/raw/main/logo.png" alt="logo" width="200">
  <br><br>
  Changelog Machine
  <br>
  <br>
</h1>

<h4 align="center">Conventional changelogs and version bumps, with zero production dependencies.</h4>

<p align="center">Requires <strong>Node 24+</strong> and <strong>Git</strong>.</p>

## Quick start

Run inside your repository:

```sh
npx changelog-machine                  # Create or update CHANGELOG.md
npx changelog-machine --dry-run        # Preview changes
npx changelog-machine --full           # Rebuild from scratch
npx changelog-machine --bump --dry-run # Preview the next version
npx changelog-machine --bump           # Update package metadata and changelog
```

- **Default:** add newer releases, refresh `Unreleased`, keep older sections.
- **Missing file:** generate the entire history.
- **`--full`:** replace all content, including manual edits.
- Never fetches, commits, tags, pushes, or publishes.

## Options

| Option | Purpose |
| --- | --- |
| `--full` | Rebuild the entire changelog |
| `--bump` | Infer and apply a version bump |
| `--bump-command <command>` | Override the metadata update command; requires `--bump` and `{version}` |
| `--dry-run` | Preview without writing |
| `--output <path>` | Set the changelog destination |
| `--repo-url <url>` | Override repository links with an HTTPS URL |
| `--resolve-contributors` | Look up verified contributor profiles |
| `--include-non-conventional` | Include other commits under Other Changes |
| `--help`, `-h` | Show usage |
| `--version`, `-v` | Show the tool version |

## Changelog format

```md
# Changelog

## v2.0.0

[compare changes](https://github.com/example/project/compare/v1.0.0...v2.0.0)

### Enhancements

- **icons:** Add new icons ([#42](https://github.com/example/project/pull/42))

### Contributors

- Philipp Kief
```

- Releases are newest first; commits within categories are oldest first.
- Separate sections for breaking changes, features, fixes, and other types.
- Release bookkeeping and merge commits are skipped.
- GitHub, GitLab, and Bitbucket links are supported.
- Contributor names honor `.mailmap`; emails are redacted.

## Incremental updates

The newest documented tag is the update boundary: only newer commits are
loaded and older sections stay untouched.

- Supports `1.2.3` / `v1.2.3` tags, including prereleases.
- Uses Git ancestry, not tag dates.
- Requires `# Changelog` and `## <tag>` / `## Unreleased` headings; invalid formatting or missing boundaries fail safely.
- Use `--full` to reformat older sections or redact historical emails.

Shallow clone? Run `git fetch --unshallow --tags` first.

## Contributor profiles

```sh
changelog-machine --resolve-contributors
```

Adds verified profile links next to author names. Network access is **opt-in**.

| Provider | Resolution | Optional token |
| --- | --- | --- |
| GitHub | Associated commit author | `GH_TOKEN` or `GITHUB_TOKEN` |
| Bitbucket | Associated user | `BITBUCKET_TOKEN` (bearer token) |
| GitLab | Git author name only | — |

Unresolved users fall back to Git author names, never emails. Lookups are cached
per author, time out after five seconds, and stop with a warning on rate limits.

## Version bumps

The highest-impact commit since the latest release wins:

| Commit | Bump |
| --- | --- |
| `!`, `BREAKING CHANGE:`, or `BREAKING-CHANGE:` | Major, even on `0.x` |
| `feat:` | Minor |
| `fix:` or `perf:` | Patch |
| Other types | None |

- Runs `npm version <next-version> --no-git-tag-version --ignore-scripts` by default, so npm must be on `PATH` unless you supply a custom command.
- The changelog is written as `## v<next-version>` only after the command succeeds and `package.json` has the planned version.
- Requires the latest tag to match the package version. Without tags, all commits are analyzed.
- Prerelease promotion and workspaces are unsupported.
- `--bump --full` rebuilds older sections too. No release-worthy commits means no changes.
- After a bump, commit and tag the release before the next update or bump.

### Custom package managers

```sh
changelog-machine --bump \
  --bump-command='bun pm version {version} --no-git-tag-version --ignore-scripts'
```

`{version}` is replaced with the exact calculated version. The command runs in the repository directory through the system shell.

`--bump-command` is **trusted, arbitrary shell input**. It must update `package.json` and any lockfiles without commits, tags, pushes, publishing, or lifecycle scripts. The tool verifies the package version only.

`--dry-run` prints the command to stderr and the changelog to stdout without running anything.

Command failures or version mismatches leave the changelog untouched, but metadata changes already made by a command are **not rolled back**. Updates are not a multi-file transaction.

## API

```ts
import {
  getReleases,
  getRepositoryUrl,
  renderMarkdown,
  resolveContributors,
} from 'changelog-machine';

const releases = await getReleases();
const repositoryUrl = await getRepositoryUrl();
const markdown = renderMarkdown(releases, { repositoryUrl });

// Optional network enrichment
const contributors = await resolveContributors(
  releases.flatMap(release => release.commits),
  repositoryUrl,
);
const enriched = renderMarkdown(releases, { repositoryUrl, contributors });
```

Also exports `parseCommit`, `recommendedBump`, `planVersion` (read-only), and TypeScript types. Pass a boundary tag to `getReleases(cwd, tag)` for incremental history. The API does not write files.

**ESM-only.** Replaces the old `printMarkdown` API and JSON configuration.

## Development

```sh
npm ci
npm run build
npm test
npm run lint
npm pack --dry-run
```

- Tests live beside source as `name.test.ts` and run directly on Node's native TypeScript support; `npm test` type-checks first.
- Source imports use `.js` to match published output; a test-only loader resolves them to `.ts`.
- TypeScript is development-only; npm ships compiled JavaScript and types.

## Releasing

Run **Actions → Release → Run workflow** on the default branch (or `gh workflow run release.yml --ref main`). Conventional commits determine the bump; with no release-worthy commits, nothing changes. The workflow updates metadata and changelog, pushes a version tag, publishes to npm, and creates a GitHub Release.

Requires npm trusted publishing for this repository and `release.yml`, and a workflow token allowed to push to the default branch. If publishing fails after the tag is pushed, recover manually; rerunning won't repeat the release.
