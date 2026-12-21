# Content authoring guide

Use this workflow for a new definition or a change to an existing one. The [active reference](content-reference.md) lists the current IDs, handlers and relationships. The [schema](../schemas/content.schema.json) and [compiler contracts](../tools/registries.mjs) determine what a definition can express. No game script or HTML edits are required for the supported behaviors below.

## Try the entire workflow safely

Run commands from the repository root using Node 22. On a fresh checkout install the locked development packages with `npm ci --ignore-scripts`. Windows PowerShell users can use `npm.cmd` in place of `npm`.

```sh
npm run content:validate
npm run content:plan
npm run content:inspect -- skill basicSwordsmanship
npm run content:demo
```

Only the browser commands require Playwright and Chromium or Chrome. They reuse the existing browser test setup. This Windows workspace has Playwright in the Codex runtime. In a new PowerShell window here, set these temporarily before running the demo or preview.

```powershell
$env:NODE_PATH = "$HOME\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules"
$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npm.cmd run content:demo
npm.cmd run content:preview -- templates
```

The demo is automated. The preview opens an isolated Chrome window for manual play. Close it to discard its test character. Both use the normal game page with an in-memory bundle at a locally intercepted test origin. They do not open a personal browser profile, write into your Growth save slot or replace the game bundle.

### Design exercise

The example is fictional test content. It carries no approval for the production catalog.

| Design intent | JSON expression | Observable result |
|---|---|---|
| A courtyard in Gwendon | A child location references `gwendon` | Practice Court appears without editing the parent |
| One drill offered in two forms | Both offerings point to `exampleDrill` | Standard costs 4 SP over 120 world seconds. Short costs 1 SP over 60 |
| Separate discovery and training | Short supplies 3 discovery and 7 XP per minute, threshold 6 | Two short cycles reveal Practice Cadence. Accept it and complete another for 7 XP |
| Alternative breakthrough path | Two completed drills AND either 10 permanent Agility OR possession of Footwork | At level 50 Rhythm qualifies even with no dedication |
| Ordinary and exceptional choices | Steady Steps is ordinary. Light Steps has a discovery fact and separate gate rules | The hidden choice never appears before discovery. Discovery alone yields a hint. Natural Agility growth makes it selectable |
| Permanent selection | Save the stable refinement ID | Reload preserves Light Steps and the Rhythm path |

For manual play, create a disposable character, visit Practice Court and start the first drill. The second button uses the standard profile. Accept the discovery. The developer controls can grant levels for testing. The automated exercise advances the existing simulation on a paused clock, sets level 50, supplies the exceptional discovery fact in its own character and raises natural Agility. The fact has no in-game discovery source in Growth. The automated test checks the 1.875% speed preview and reloads after selection.

## 1. Translate the approved design

Record the design reference, purpose, permanent IDs, expected outcomes, numerical inputs and any deliberately unresolved rules in a review note outside `content/`. Agree on which effects operate now. An inactive registry entry can reserve a name, but it cannot supply an activity bonus. Defer unsupported behavior for a separate design and engine review.

Use three distinct identifiers where appropriate. A skill identifies proficiency, an activity identifies repeatable work and an offering identifies one local instance. Never derive an ID from a mutable display name or geographic path. Standard IDs start with a lowercase letter and use letters, digits and optional dot-separated segments. Attribute keys preserve their registered capitalization. Keep skill IDs, local offering IDs, refinement IDs and location IDs stable across revisions.

### Reusable templates

The three linked JSON files are the complete example. The four fragments are read directly from them by [the template command](../tools/template.mjs). Copy the displayed JSON into the indicated position. The command writes only to the terminal.

| Template command argument | Source | Destination |
|---|---|---|
| `skill` | [Skill module](../authoring/templates/skill.json) | A file under `content/skills/` |
| `ordinary` | [Steady Steps](../authoring/templates/skill.json) | One item in a skill's `data.refinements` |
| `exceptional` | [Light Steps](../authoring/templates/skill.json) | Another item in `data.refinements` |
| `qualification` | [Rhythm rule](../authoring/templates/skill.json) | An insight rule, gate requirement or supported requirement field |
| `activity` | [Activity module](../authoring/templates/activity.json) | A file under `content/activities/` |
| `location` | [Location module](../authoring/templates/location.json) | A file under `content/world/` |
| `offering` | [Short drill](../authoring/templates/location.json) | One item in a location's `data.offerings` |

```sh
npm run --silent content:template -- skill
npm run --silent content:template -- exceptional
npm run --silent content:template -- qualification
npm run --silent content:template -- offering
```

For actual game work, create a new UTF-8 JSON module with `schemaVersion` 1, `purpose` set to `game`, one domain in `type` and a nonempty `definitions` array. Start each new definition at `draft`. Replace the example IDs, references, names, descriptions and numbers together. The example skill and activity depend on one another. If copying only one, retarget every reference to existing content. Keep all original demonstration and synthetic files outside `content/`. The compiler rejects either purpose anywhere in that tree. It also rejects comments, trailing commas, duplicate properties, unexpected fields and implicit numeric conversions.

### Field decisions

- **Skills.** Choose exactly one primary classification and distinct optional secondary classifications. Tags describe content. Only explicit effect contexts activate mechanical handlers. Declare each allocated effect, bind implemented effects to activity IDs and use one conversion rate per effect within that skill.
- **Allocations.** Supply the protected share explicitly. Each inherent, original and refinement distribution must sum to one. Balanced reuses the original distribution. The example's share is illustrative. For new Diversity skills use 0.4 inherent with matching proportional distributions unless the design specifies otherwise.
- **Refinements.** IDs are unique within a skill. Avoid collisions with Balanced, other IDs and option labels. An ordinary choice may be unconditional. If supplying requirements, specify both 50 and 75. Exceptional choices require both rules and a separate discovery fact. Use contextual prose for hints and keep exact unrevealed criteria out of player text.
- **Qualifications.** Put one or more rules inside each `all` or `any` group. Use `skillLevel` for current ownership and `highestSkillLevel` for archived development. Use `natural` for natural growth and `attribute` for the permanent total. Use the stable refinement ID in `choice`. See [required and optional arguments](content-reference.md#qualifications). Every branch validates even if an earlier alternative already passes. The historical merger and evolution contracts do not create gameplay events.
- **Activities.** Use world seconds and SP per cycle. Effort and contribution amounts are per world minute. Discovery and experience must both be supplied, including explicit zeroes. Exertion, fatigue tag and familiarity floor use the existing Growth fields.
- **Locations.** Set the parent by typed reference or explicit null, plus display order and availability. A parent does not grant ownership, travel, discovery or eligibility. A location must be reachable through the existing directory to appear in manual play. The compiler can validate a parent without establishing a playable route.
- **Offerings.** Give each a globally unique ID. Reuse the activity by reference. Local duration and stamina cost override only their own fields. A supplied contribution array replaces the entire base list. An empty list removes both channels locally. Omitted fields inherit the base values.

## 2. Validate and inspect

```sh
npm run content:validate
npm run content:plan
npm run content:inspect -- activity running
npm run content:inspect -- offering running
npm run content:inspect -- qualification skillLevel
```

Validation checks all statuses and the manifest without writing files. The plan lists unpublished work. The inspection command uses active definitions and a fresh character by default. Add a path to a local schema 2 save as the last argument for a character-specific trace. Keep personal saves outside the repository.

For a trial, replace the following illustrative IDs with your own. Select all interdependent drafts or approved records together. The optional inspection target uses a single `type:id` token.

```sh
npm run content:plan -- skill:mySkill activity:myDrill location:myCourt --inspect skill:mySkill
npm run content:plan -- skill:mySkill activity:myDrill location:myCourt --inspect offering:myLocalDrill
npm run content:preview -- skill:mySkill activity:myDrill location:myCourt
```

The [planning command](../tools/authoring.mjs) first validates the original sources. It then changes only the named records in memory, checks the proposed manifest and reports each source file, status path, old status and proposed typed entry. It never approves a definition, writes a manifest, promotes an unnamed dependency or enables a production build bypass. A missing dependency is an error. The preview uses the same plan. With no IDs it tests current active source edits.

**Editing an existing definition.** Change the original file on an isolated local branch or worktree and retain its ID. Keep an active record active while testing local revisions. Do not create a second definition with the same ID. If the revision depends on new unpublished content, use a coordinated local candidate with matching statuses and manifest entries, or express the design in isolated templates first. An active source pointing to a draft fails initial validation. Inspect incoming references before removal or repurposing. Renaming labels and moving files are distinct from retiring IDs. Retiring IDs can invalidate saved characters.

### Reading failures

Diagnostics identify a file, typed ID, JSON path and reason. Array indexes start at zero. Selecting only the example location in the isolated test gives the following failure because the activity is still a draft.

```text
authoring/templates/location.json | location:exampleCourt | /definitions/0/data/offerings/0/activity/id | activity:exampleDrill is draft, expected active
```

Select the activity and its linked skill in the same trial. A missing reference instead calls for correcting the ID or supplying its definition. A missing XP value requires an explicit number. A failed qualification in a successful inspection describes the test character's state. Follow each branch to distinguish an unmet alternative from a failed parent condition.

## 3. Verify and approve

| Status | Validated | Eligible for the actual manifest |
|---|---|---|
| `draft` | Yes | No |
| `approved` | Yes | No |
| `active` | Yes | Required exactly once |

1. Compare the trial with the accepted design. Verify navigation, base and local costs, both rates, applicable qualification branches, discovery visibility, hints, selected effects and reload. Include negative cases and a narrow viewport.
2. Record the IDs, source changes, expected and observed results, unresolved design decisions and reviewer approval. Set a new definition to `approved` only after design review. This status still keeps it out of the game. For existing active edits record approval in the review instead of removing a required dependency.
3. When separately authorized for inclusion, review the proposed entries. Change the approved records to `active` and add each typed reference exactly once to [release.json](../content/release.json) in the same change. Preserve existing entries. The compiler enforces current readiness and references. Human approval history belongs in the review record.
4. Rebuild locally, regenerate the reference and run checks. Review source, manifest, generated bundle and reference diffs together. Never hand-edit the generated outputs.

```sh
npm run content:validate
npm run content:build
npm run content:reference
npm run check
node tests/skills-browser.cjs
node tests/world-browser.mjs
node tests/skills-content-browser.mjs
node tests/persistence-browser.mjs
npm run content:demo
```

The reference is generated from the validated active catalog and the same qualification contracts used by the compiler. The normal check rejects stale reference or bundle bytes. Source files remain authoritative. The existing staging step recompiles and checks bundle identity before copying only allowed public assets. No command above deploys.

The historical Growth benchmark uses the frozen Foundations catalog. Into the Wilds checks 53 skills, 141 activity configurations, 29 locations including Gwendon, 62 items and four wildlife definitions. Review release-specific assertions alongside approved changes.

Each selectable configuration is a normal activity with its own stable ID and offering. Supply a `selection` object with the shared group ID and name and the specific subject and focus labels. One authored pair represents one option. The first offered configuration per subject is its initial preview. Reuse the group ID and name consistently, and keep subject/focus pairs unique. The save stores the selected activity ID per group independently of the active offering.

A contribution may include a `learning` rule using the qualification registry. See [the training activities](../content/activities/training.json) for independent checks on two primary skills. Activity requirements control feasibility. Learning controls only one contribution. Gathering success controls only the resource outcome. When replacing contributions on a local offering, include its learning rules in the replacement list.

Give each item a stable ID and name. Add up to two factual strings in `data.properties` and pair a readable `classification` with a registered `rarity` ID. See [Artisan items](../content/items/artisan.json).

For selectable production use one distinct subject per product in a family and keep the activity ID stable. Set an optional two-way route on the destination using `"travel":{"from":"gwendon","seconds":180}`. Geography remains separate. The current interface supports routes along displayed links. See [Artisan sites](../content/world/gwendon/artisan.json).

Production uses whole stacks. An activity can specify an output such as `{"item":"ironIngot","quantity":1}` and an optional list of distinct ingredients such as `"inputs":[{"item":"ironOre","quantity":2}]`. Both reference active item IDs and use positive integer quantities. Include items in the release manifest. Review the generated Production table and test interruption and ingredient exhaustion.

For gathering with no ingredients, an optional `successChance` strictly between 0 and 1 sets the base probability. Omit it for guaranteed production. Skill contexts using the success handler must target probabilistic activities. Their rate is percentage points per allocated effectiveness point. No activity receives a success bonus from its tags.

For multi-output processing, use one primary `output` and a nonempty `additionalOutputs` array of distinct stacks. Outputs cannot overlap inputs. The ledger checks all quantities before committing. See [wildlife processing](../content/activities/wilds.json).

For wildlife, register the species and allowed methods in [wildlife.json](../content/wildlife.json). An empty methods list and no carcass keep a species unavailable. A hunting or trapping activity references its wildlife ID, uses the species name as its selection subject and awards exactly one corresponding carcass on success. Location offerings control the target list.

### Review record to copy

- Design source and reviewer
- Typed IDs, dependencies, affected existing saves and changed files
- Expected numbers, eligibility, hidden behavior and player wording
- Validation and inspection results, including a failing case
- Browser playthrough, save/reload, narrow layout and regression evidence
- Remaining concerns and approval for design or inclusion
- Planned manifest changes and generated diff review

For a larger approved catalog, repeat [the scale measurements](foundations-indexes.md) and check actual target devices. A narrow desktop viewport tests layout only. No regional loading, database, new handler, publication service or expanded skill catalog is part of this workflow.
