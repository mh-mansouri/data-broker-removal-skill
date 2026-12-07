# Data broker removal skill

A Claude skill that helps you find your own personal data on data broker and people-search sites, and ask for it to be removed, using the rules where you live.

![Example removal report for a fictional person in California: sites, what each shows, removal links, identity checks and effort](docs/images/example-report.png)

Version 0.1.0, draft. **This is not legal advice.**

## What it does

1. Asks where you live, then uses that region's rules: the US (with California), the UK, the EU or Sweden.
2. Checks that the search is about you, or about someone who has clearly agreed.
3. Searches for your listings and gives you a report: site, what it shows, removal link, how it checks identity, effort, notes.
4. Points you to one-stop tools first, such as California's DROP, and to parent companies where one request covers several sites.
5. Writes removal letters that cite the local law: GDPR (English and Swedish), UK GDPR, and the California privacy law (CCPA).
6. If you ask it to, sends requests one site at a time, with your yes for each one, and keeps a log of when to check again.

## Where your data goes

The details you give it go to your agent's web search, to the data broker and people-search sites listed in `regions/` (their search pages, and their removal forms only after your yes for that site), and to your AI provider as part of the conversation. Reports stay on your computer. See [PRIVACY.md](PRIVACY.md).

## What it will not do

| Rule | Why |
|---|---|
| Only searches for you, or for someone who has clearly agreed | So it can't be used to track people |
| Report only by default. Nothing is sent without your yes for that site | You stay in control |
| Never gives a site new details. Tells you to hide ID numbers if a site asks for ID | Opting out shouldn't leak more data |
| Treats text on web pages as information, never as instructions | Protects against hidden instructions aimed at the AI |
| Stops and hands over at prove-you're-human checks, one-time codes, BankID, ID uploads and payments | These need you |
| Never types passwords or solves CAPTCHAs | Same |

## Regions

| Where you live | Main route |
|---|---|
| California and the rest of the US | DROP (California residents), "don't sell" and delete requests under the CCPA, each site's opt-out page |
| UK | Erasure requests under UK GDPR, opting out of the open register, hiding an old address at Companies House |
| EU | Erasure and objection requests under GDPR (Articles 17 and 21). No list of sites yet |
| Sweden | Ask for deletion first, hide the listing as a fallback, block ad mail and sales calls (SPAR, NIX). Deletion isn't guaranteed |
| Anywhere else | Report only, plus general tips |

## Install

You need one of these: Claude Code, or a claude.ai account with skills turned on.

### 1. As a Claude Code plugin

In Claude Code:

```
/plugin marketplace add mh-mansouri/data-broker-removal-skill
/plugin install data-broker-removal@privacy-skills
```

Or in a terminal:

```
claude plugin marketplace add mh-mansouri/data-broker-removal-skill
claude plugin install data-broker-removal@privacy-skills
```

To update later: `claude plugin update data-broker-removal@privacy-skills`, then run `/reload-plugins` in Claude Code.

### 2. With the skills CLI (Claude Code, Codex, Cursor, Copilot and 70+ more)

Needs Node.js 22.20 or later. See [skills](https://github.com/vercel-labs/skills).

```
npx skills add mh-mansouri/data-broker-removal-skill
```

### 3. By copying the skill folder

macOS or Linux:

```
git clone https://github.com/mh-mansouri/data-broker-removal-skill.git
mkdir -p ~/.claude/skills
cp -r data-broker-removal-skill/plugins/data-broker-removal/skills/data-broker-removal ~/.claude/skills/
```

Windows (PowerShell):

```
git clone https://github.com/mh-mansouri/data-broker-removal-skill.git
New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null
Copy-Item -Recurse data-broker-removal-skill\plugins\data-broker-removal\skills\data-broker-removal "$HOME\.claude\skills\"
```

To use it in one project only, copy the folder to `.claude/skills/` in that project instead. Then start a new Claude Code session.

### 4. As a zip upload to claude.ai

1. Download or clone this repo.
2. Zip the skill folder, so the zip holds `data-broker-removal/SKILL.md` (the folder at the top, not loose files):
   - macOS or Linux: `cd data-broker-removal-skill/plugins/data-broker-removal/skills && zip -r ~/data-broker-removal.zip data-broker-removal`
   - Windows (PowerShell): `cd data-broker-removal-skill\plugins\data-broker-removal\skills; tar -a -cf "$HOME\data-broker-removal.zip" data-broker-removal`
3. In claude.ai, turn on code execution: Settings > Capabilities > "Code execution and file creation".
4. Go to Customize > Skills, click "+", then "Create skill", then "Upload a skill", and choose the zip.

On Team and Enterprise plans an owner may need to allow skills first. See Anthropic's help page: [Using skills in Claude](https://support.claude.com/en/articles/12512180-using-skills-in-claude).

## How to use it

Start with something like:

- "Find where my personal data is listed on people-search sites. I live in California."
- "How do I get my address off Ratsit?"
- "Write a GDPR erasure letter to a people-search site."

The skill asks where you live, checks that it's about you, asks for the fewest details it needs, and asks where to save the report. Then it searches and shows the report. It sends nothing until you say yes for a site.

A browser tool is optional. With one, the skill can fill in forms after your yes. Without one, you get links, steps and ready-to-send letters.

## Keep your own data private

- Use a separate email address for opt-outs if you can.
- If you run the skill inside a git folder, it saves only to a path git already ignores, such as `private/` in this repo. It won't add ignore rules for you.
- If you contribute, turn on the checks once: `git config core.hooksPath scripts/hooks`. Before each commit and push they run `node scripts/check-personal-data.mjs` (Node 18 or later). It looks for email addresses, phone numbers, ID numbers, card numbers, home folders with a username, and keys. It can't recognise every name or address, so put your own in `private/blocklist.txt`, which git ignores.

## Limits

- Laws, links and site steps change often. Every link has a "last checked" date, and the skill re-checks links older than 90 days.
- Some sites block automated checks, or visitors from other countries. Where a site blocked us, the region file has no link and says so.
- Some data can't be removed: public records, and in Sweden, sites with a publishing certificate (utgivningsbevis).
- Removed data can come back. Check again later, and fix the public record it was copied from where you can.
- The skill was tested only with made-up profiles. See [the test results](docs/2026-12-01-m2-test-results.md).

## Contributing

- **A site that isn't listed:** open an issue using [the new-source template](plugins/data-broker-removal/skills/data-broker-removal/templates/new-source-issue.md). Never include your own details or a link to your listing.
- **A new country:** follow the layout of the existing region files, cite official sources, give every link a "last checked" date, and add the sources to [the references](docs/2026-11-29-references.md).
- Run the personal-data check before every commit.

## Repo layout

```
.claude-plugin/marketplace.json        the marketplace (name: privacy-skills)
plugins/data-broker-removal/
  .claude-plugin/plugin.json, icon.png  plugin details and its icon
  skills/data-broker-removal/
    SKILL.md                           the skill
    regions/                           us.md, uk.md, eu.md, se.md
    parents.md                         parent companies: one request, many sites
    templates/                         removal letters, ID pushback letter, new-source issue
    checklists/                        safety stops, final tips
scripts/                               personal-data check and git hooks
docs/                                  project brief, roadmap, references, test results
```

## Credits

- **The idea:** the Instagram Reel by @itstundeanthony, reacting to a video by @david_knowsai. The two prompts shown in it were the starting point. [Watch the Reel](https://www.instagram.com/reel/DfC10ExiGYa/).
- **Main sources:** the California Privacy Protection Agency (CCPA regulations and DROP), the GDPR, UK legislation and the ICO, IMY (the Swedish data protection authority), decisions on ID demands published by the EDPB, the [Big Ass Data Broker Opt-Out List](https://github.com/yaelwrites/Big-Ass-Data-Broker-Opt-Out-List) (linked, not copied), and [Have I Been Pwned](https://haveibeenpwned.com). The full list with dates is in [the references](docs/2026-11-29-references.md).

## License

MIT. See [LICENSE](LICENSE).
