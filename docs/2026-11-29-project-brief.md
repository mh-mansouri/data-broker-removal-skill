# Project brief: data broker removal skill

Written: 2026-11-29. Facts marked "to verify" were read from video frames or secondary sources and must be checked before going into the skill.

## 1. Goal

Build an open-source Claude skill that anyone can install. It helps a person:

1. find where their own personal data is listed on data broker and people-search sites,
2. see what each site shows and how to remove it,
3. send removal requests, with the user approving each one,
4. track the requests and check again later.

It must work by region (US, UK, EU, Sweden in v1), be honest about what can and can't be removed, and contain no personal information about its author.

## 2. Source Reel

| Item | Detail |
|---|---|
| URL | https://www.instagram.com/reel/DfC10ExiGYa/ |
| Posted by | A UK creator, in a "Fact or Hype?" format. Credited in the README and the references. |
| Reacting to | A video by a US creator ("Claude erased my digital footprint") |
| Date shown | October 28 (2026) |
| Caption | Offers a "setup guide" if you comment "erase". Not used, because it needs a comment posted from an account. |

## 3. Prompts shown in the Reel (exact text, read from the video frames)

**Prompt 1**

> Find every data broker and people search website displaying my personal information. Show me what each site has about me and include the direct link to request removal.

Below it, the user pasted their personal details: name, location, email and phone.

**Prompt 2**

> Now use Chrome to go to every one of those sites and submit the removal request for me.

## 4. What the Reel showed

| Run | What happened |
|---|---|
| US creator, Prompt 1 | Claude returned a table of what it found (full name, age, address, phone, email, relatives), each with the site it came from. It also listed an opt-out link for each site, wrote ready-to-send opt-out emails, and suggested checking each request again about 45 days later. |
| US creator, Prompt 2 | Claude used Chrome to open each site and submit requests. The end screen read "Removed from 14 sites", with statuses such as "confirmed" and "email verified". Not verified: which sites, and how many really went through. |
| UK creator, Prompt 1 | Found on a few UK sites. All of them traced back to public records: an old company register filing and the electoral roll. |
| UK creator, Prompt 2 | Claude filled in the removal forms on two UK sites. It got stuck on a "prove you're human" sum, which the creator solved. Both sites then sent confirmation emails that the creator had to click. |
| UK creator, left over | An email to the local council to opt out of the open register, an erasure request to another site, and a paid form to hide an old address on the company register. All of these needed the creator. |
| Setup detail | The UK creator's session ran in "Bypass permissions" mode. Our skill must not depend on that: it stops and asks. |

**Takeaway:** it partly works. A person is still needed for prove-you're-human checks, email confirmations, BankID, ID uploads and some forms. The biggest win is a tidy report plus ready-to-send requests.

## 5. Key facts learned (sources in the references file)

| Topic | Fact |
|---|---|
| Sweden | Updated 2026-11-30. Ask for deletion first (GDPR Art. 17). If refused, hide the listing with BankID and complain to IMY, the Swedish data protection agency. Deletion isn't guaranteed. Many of these sites have a publishing certificate (utgivningsbevis), which gives them constitutional protection. On 3 Nov 2026 IMY reprimanded MrKoll and Upplysning over deletion requests. Ratsit, Merinfo, Hitta and Eniro weren't covered, and the decisions can be appealed. [likely] |
| Sweden, prevention | NIX-Adresserat blocks ad mail addressed to you, and a block in SPAR (the state address register) stops your address being handed out for direct marketing. NIX-Telefon blocks sales calls, now including mobile phones. |
| California | DROP sends one deletion request to more than 500 registered data brokers. From August 1, 2026, brokers must process requests every 45 days. Only California residents can use it. |
| California, verifying who you are | A "don't sell or share my data" request needs no verified identity, and a business can't ask for more information than it needs (CCPA regulation 7026). A business can ask a helper acting for you for your signed permission (regulation 7063). |
| California, browser signal | An opt-out signal sent by your browser, such as Global Privacy Control, counts as an opt-out request. |
| EU and UK | Under GDPR, a company may ask for extra ID only when it has reasonable doubts about who is asking (Article 12(6)). Regulators have reprimanded companies for demanding photo ID without such doubts. |
| Parent companies | One PeopleConnect suppression request covers TruthFinder, Intelius, Instant Checkmate and US Search. PeopleConnect refuses requests sent by third parties on someone's behalf. |
| AI chatbots | OpenAI accepts requests to keep your personal data out of ChatGPT answers through its Privacy Portal, with or without an account. It needs ID or other proof, and it doesn't remove anything from websites. |
| Google | "Results about you" can watch for your phone number, email and home address in Google Search and request their removal. Whether it works in each country: to verify. |
| Face search engines | Each one keeps its own index, so you opt out of each separately. Opting out means uploading a photo of your face. |
| US lists | The "Big Ass Data Broker Opt-Out List" is a well-known, US-focused list. Its license is marked "other", so link to it and don't copy it. |

## 6. Not in scope for v1

- Paid removal services, or connecting to them.
- Solving CAPTCHAs, typing passwords, or handling one-time codes or BankID.
- Searching for anyone other than the user, unless that person has clearly agreed.
- Legal advice. The skill says so plainly.

## 7. Open decisions (Claude: ask me about these)

| Decision | Suggestion |
|---|---|
| Repo name | `data-broker-removal-skill` |
| Name shown as owner in `marketplace.json` | A project name instead of a personal one, if the format allows it |
| Marketplace name | Something neutral, such as `privacy-skills`. It must not imitate Anthropic's official names. |
| License | MIT, with the holder "data-broker-removal-skill contributors" |
| Regions in v1 | US (with a California section), UK, EU (general), Sweden |
| Where personal runs happen | `private/` in this repo (gitignored), or a separate folder outside the repo |
