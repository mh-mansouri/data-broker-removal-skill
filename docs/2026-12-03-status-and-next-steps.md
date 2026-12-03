# Status and next steps

Written: 2026-12-03. Read this first in a new session, after `CLAUDE.md`.

## Where things stand

| Milestone | Status |
|---|---|
| M0 to M2: set up, build v1, tests | Done. See [the test results](2026-12-01-m2-test-results.md). |
| M3: personal run | Done. Results are only in `private/`, never in git. It led to commit 9b22545 (below). |
| M4 and M5: get ready, publish | Done. v0.1.0 is public on GitHub. All three installs were tested, including the plugin install from GitHub and a claude.ai upload (10 of 10 manual tests passed). |

## Changes after the personal run (commit 9b22545)

| Change | Where |
|---|---|
| `.playwright-mcp/` (page copies saved by the browser tool) is ignored, and the check blocks it | `.gitignore`, `scripts/check-personal-data.mjs` |
| The skill checks where its browser tool saves page copies, and offers to delete them at the end | `SKILL.md` steps 3 and 9, `checklists/safety-stops.md` |
| The report's first steps follow the region file, deletion request included | `SKILL.md` step 6, `regions/se.md` |
| Ratsit's removal page moved to /tabort. Birthday.se added. Both checked live on 2026-12-03. | `regions/se.md`, references log |

These text changes haven't been through the M2 behaviour tests. The test harness lived in a temporary folder on another PC and isn't in the repo.

## Outreach

| Where | What | Status on 2026-12-03 |
|---|---|---|
| karanb192/awesome-claude-skills, PR #901 | Adds the skill to the list | Open. Its link check fails for every recent PR, not just this one. A comment explaining that is posted. |
| alirezarezvani/claude-skills, issue #1197 | Port the skill into that repo | The maintainer welcomes a PR to `dev` under `ra-qm-team/skills/data-broker-removal/`. Our two questions are still unanswered, but the port no longer depends on them (see below). |
| karanb192/awesome-claude-skills, PR #904 | Adds ai-project-architect (another project) | Open. Same repo-wide link-check failure: 17 dead links already in their list, ours returns 200. |

## What the claude-skills port needs

From that repo's `CONVENTIONS.md` (on `dev`, read 2026-12-03) and the maintainer's comment:

| Need | Our skill today |
|---|---|
| Frontmatter only `name`, `description`, `license`, `metadata` | We also use `compatibility`. Move it under `metadata`. |
| Details in `references/` | Ours are in `regions/`, `templates/`, `checklists/` |
| Sections: Anti-Patterns, Cross-References (link `gdpr-dsgvo-expert`), Proactive Triggers (4 to 6), Output Artifacts (4 to 6 lines), Related Skills | Missing |
| `evals/evals.json` with 2 to 3 cases that fail without the skill | Missing |
| Two stdlib Python scripts with `--help`, `--sample`, JSON output, exit codes 0/1/2: a letter generator (region and law to a GDPR, UK GDPR or CCPA request) and a follow-up log with the legal deadlines | Missing. The deadlines are already in the region files. |
| Draft only: the user sends every request | Drop the browser form filling in the port |
| No link to this repo in their README or SKILL.md. Credit goes in `authoring-notes.json` and `LICENSE` | To confirm (question 2 above) |
| Pass their four checks: `skill_validator.py`, `quality_scorer.py`, `script_tester.py`, `skill_security_auditor.py --strict` | Not run yet |
| PR to `dev`, rebased, no merge history | Ask before pushing or opening the PR |

## The port is built (2026-12-03)

Built in a local clone of the fork, branch `feature/data-broker-removal`, one commit on top of `dev` (6af9ea2). Not pushed.

| Item | Result |
|---|---|
| Question 1 (`--json` or `--output json`) | Both work. Sibling ra-qm scripts use `--output text\|json`. |
| Question 2 (`authoring-notes.json`) | Precedent: `marketing-skill/skills/aeo/.claude-plugin/authoring-notes.json`, so ours is at `ra-qm-team/skills/data-broker-removal/.claude-plugin/authoring-notes.json` |
| Scripts | `request_letter.py` (GDPR and UK GDPR erasure in English or Swedish, ID pushback, CCPA opt-out and delete) and `followup_log.py` (deadlines and complaint route). Stdlib only, `--sample`, exit codes 0/1/2. |
| Draft only | Form filling and sending removed. The safety stops say the user sends. |
| Sections and evals | Anti-Patterns, Proactive Triggers, Output Artifacts, Cross-References, Related Skills; 3 eval cases |
| Their checks | Structure 100/100, scripts 2/2 pass, security audit PASS (0 critical, 0 high). Quality score 56.4: their scorer wants frontmatter fields that CONVENTIONS.md forbids; `gdpr-dsgvo-expert` scores 54. |

Pushed with the owner's OK and opened as alirezarezvani/claude-skills#1202 (2026-12-03).

Also opened: karanb192/awesome-claude-skills#905, which fixes the 17 dead links that fail the link check on every PR there, #901 included.

## Next steps

1. Watch #1202 for review comments and answer them (ask the owner before replying).
2. If the maintainer answers the two questions differently, adjust the port in the PR.
3. When #905 is merged, check that #901 passes its link check.
2. Optional: re-run behaviour tests on the 9b22545 text changes.
3. Optional: replace the claude.ai upload with a zip built from the current `main`, since `SKILL.md` changed.

## Setting up on a new PC

| Step | Command or action |
|---|---|
| Turn on the hooks | `git config core.hooksPath scripts/hooks` |
| Commit identity for this repo | Set `user.name` to the GitHub username and `user.email` to the GitHub no-reply address, with `git config` (repo only). Otherwise the check blocks the commit. |
| Your own words for the check | Create `private/blocklist.txt` (gitignored) |
