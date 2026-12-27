import { parseCommit } from '../commits/parse.js';
import { redactEmails } from '../contributors/privacy.js';
import type { Options, ParsedCommit, Release } from '../types.js';
import { contributorLines } from './contributors.js';
import {
  commitReference,
  compareUrl,
  linkIssueReferences,
  type Repository,
  repositoryBase,
} from './links.js';
import { capitalizeMessage, plainText, safeText } from './text.js';

interface CommitGroup {
  key: string;
  title: string;
}

const breakingGroupKey = 'breaking';
const otherGroupKey = 'other';

const commitGroups: readonly CommitGroup[] = [
  { key: breakingGroupKey, title: 'Breaking Changes' },
  { key: 'feat', title: 'Enhancements' },
  { key: 'fix', title: 'Fixes' },
  { key: 'perf', title: 'Performance' },
  { key: 'docs', title: 'Documentation' },
  { key: 'refactor', title: 'Refactors' },
  { key: 'test', title: 'Tests' },
  { key: 'build', title: 'Build' },
  { key: 'ci', title: 'CI' },
  { key: 'chore', title: 'Chores' },
  { key: 'revert', title: 'Reverts' },
  { key: otherGroupKey, title: 'Other Changes' },
];

const knownGroupKeys = new Set(commitGroups.map((group) => group.key));

const noteLineBreakPattern = /\r?\n/;

function groupKey(commit: ParsedCommit): string {
  if (commit.breaking) return breakingGroupKey;
  return knownGroupKeys.has(commit.type) ? commit.type : otherGroupKey;
}

function entry(commit: ParsedCommit, repository?: Repository): string[] {
  const scope = commit.scope ? `**${plainText(commit.scope)}:** ` : '';
  const reference = commitReference(commit, repository);
  const lines = [
    `- ${scope}${linkIssueReferences(safeText(capitalizeMessage(commit.description)), repository)} ${reference}`,
  ];
  for (const note of commit.breakingNotes) {
    const parts = linkIssueReferences(
      safeText(capitalizeMessage(note)),
      repository
    ).split(noteLineBreakPattern);
    lines.push(
      `  - ${parts[0]}`,
      ...parts.slice(1).map((line) => `    ${line}`)
    );
  }
  return lines;
}

export function renderMarkdown(
  releases: Release[],
  options: Options = {}
): string {
  const repository = repositoryBase(options.repositoryUrl);
  const lines = ['# Changelog'];
  for (const release of releases) {
    lines.push('', `## ${plainText(release.tag)}`);
    if (repository && release.previousTag) {
      lines.push(
        '',
        `[compare changes](${compareUrl(repository, release.previousTag, release.tag)})`
      );
    }
    const commits = release.commits
      .map((commit) => parseCommit(commit, options.includeNonConventional))
      .filter((commit): commit is ParsedCommit => commit !== undefined);
    const grouped = new Map<string, ParsedCommit[]>();
    for (const commit of commits) {
      const key = groupKey(commit);
      const list = grouped.get(key) ?? [];
      list.push(commit);
      grouped.set(key, list);
    }
    for (const { key, title } of commitGroups) {
      const entries = grouped.get(key);
      if (!entries?.length) continue;
      lines.push('', `### ${title}`, '');
      for (const commit of entries) lines.push(...entry(commit, repository));
    }
    const contributors = contributorLines(commits, options);
    if (contributors.length) {
      lines.push('', '### Contributors', '', ...contributors);
    }
  }
  return redactEmails(`${lines.join('\n')}\n`);
}
