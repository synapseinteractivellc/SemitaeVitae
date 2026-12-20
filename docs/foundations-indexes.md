# Foundations · Milestone 8 review

## Findings

The large fixture built a 9,271,442-byte uncompressed script. Chrome spent 107.2 ms executing the catalog and index initialization code. The mixed lookup batch took 1.80 ms for 100,000 requests. The one-minute 100× Growth simulation produced the accepted numerical result at every size. These are desktop measurements for the stated workload. They do not establish a mobile, network or frame-time budget.

One measurable issue was unnecessary save growth. Rendering a button or refreshing its counter used to allocate a permanent statistics record for an activity the character had never attempted. The interface now reads a missing count as zero. The engine still allocates statistics when simulation starts recording activity time. This change requires no save reset. Existing saved counters remain intact.

| Schema 2 save in bytes | Small | Medium | Large |
|---|---:|---:|---:|
| Before fix, first synthetic location | 6,419 | 6,026 | 6,031 |
| Before fix, browse every synthetic site | 21,526 | 105,770 | 343,770 |
| After fix, first synthetic location | 5,289 | 5,289 | 5,289 |
| After fix, browse every synthetic site | 5,289 | 5,289 | 5,289 |
| After fix, populate activity time and discovery across the fixture | 22,905 | 125,214 | 369,356 |

The first two rows came from a separate run before changing the UI. Both browsing cases return to the same site and serialize the same ten-skill character with a fixed timestamp. The last row is a constructed stress case. It assigns one world second of statistics and runs discovery for one second per added activity. It is not a playtime forecast.

## Measured scale baselines

| Input | Small | Medium | Large |
|---|---:|---:|---:|
| Skills | 100 | 500 | 1,000 |
| Activities | 250 | 1,500 | 5,000 |
| Locations including Gwendon | 25 | 150 | 500 |
| Relationships | 1,000 | 10,000 | 50,000 |
| Qualification trees | 250 | 2,500 | 10,000 |
| Leaf conditions in those trees | 744 | 7,494 | 29,994 |

The totals include Growth. A relationship is one parent link, offering, contribution row, local replacement contribution row or skill effect context. A contribution row carries two independent rates. Registry labels, qualification references and derived reverse links are excluded from this count. Each authored root rule counts once. Synthetic insights combine permanent Strength with either possession of a synthetic skill or a completed synthetic activity. The benchmark character owns only the original Growth skills and has no synthetic completions, so these trees exercise both alternatives. The leaf count describes the data, not a count of executed instructions.

[The generator](../tests/scale-workloads.mjs) creates deterministic modules of up to 100 definitions in memory. New locations branch six ways under a test site in Gwendon. Each added activity has one offering. Every tenth offering replaces its contribution list. Skills have two classifications, two tags, two effect contexts and ordinary refinements. References are distributed systematically rather than sampled from a finished world. Only isolated copies satisfy the test manifest. No synthetic sources, manifest entries or generated test bundles are written to the production tree.

| Build and initialization | Small | Medium | Large |
|---|---:|---:|---:|
| Parse, validate, resolve and order records (ms) | 46.76 | 148.43 | 453.54 |
| Canonical serialization and script generation (ms) | 7.79 | 50.75 | 182.12 |
| Total compilation (ms) | 54.91 | 199.18 | 639.47 |
| Generated UTF-8 script (bytes) | 321,616 | 2,388,089 | 9,271,442 |
| Catalog creation and classification, tag, effect and dependency indexes (ms) | 8.1 | 29.5 | 66.7 |
| World, offering and contribution indexes (ms) | 3.1 | 13.1 | 38.9 |
| Skill and rarity views (ms) | 0.4 | 1.5 | 2.5 |
| Combined initialization (ms) | 12.1 | 44.0 | 107.2 |
| Retained Chrome JS heap increase (bytes) | 969,872 | 4,737,556 | 14,691,188 |

| Browser workload | Small | Medium | Large |
|---|---:|---:|---:|
| 100,000 mixed lookups (ms) | 1.43 | 1.68 | 1.80 |
| One full qualification pass (ms) | 0.210 | 1.285 | 4.080 |
| 600 simulation ticks at 1× (ms) | 0.5 | 0.5 | 0.4 |
| 600 simulation ticks at 100× (ms) | 6.4 | 4.7 | 4.3 |
| Render ten skill cards with one gate (ms) | 2.348 | 1.740 | 1.764 |
| Render one location (ms) | 2.128 | 1.308 | 1.172 |
| Activity buttons at that location | 17 | 11 | 11 |

### Environment and measurement boundaries

- Windows x64 10.0.26300, Intel Core i9-12900KF, 24 logical processors, 16 GiB RAM reported to Node. Node v22.14.0, Playwright 1.62.1, headless Chrome 159.0.8154.112 at 1280 × 900.
- Each size uses one warm-up build followed by three measured builds and three fresh browser contexts. Each table cell is the median of the relevant measurements. Totals are measured per trial before taking medians, so component medians may not sum to the total. All builds at a given size must produce identical bytes. Generation, filesystem I/O and network transfer are excluded.
- Browser timers wrap execution of the generated script, world view and skill view. They exclude fetch and initial script parsing. Chrome DevTools reports used JavaScript heap after forced garbage collection on the loaded page minus a blank page. That delta includes game scripts and the page's initial state. It excludes much native DOM memory and does not measure peak process memory.
- One lookup batch performs 10,000 rounds of ten indexed requests. Each round reads a typed skill ID, primary and secondary classifications, a tag, activities at a site, both directions of base training links, children of Gwendon and both directions of local training links. The test consumes record presence or bucket length. Iterating every returned record would cost additional time. Lookup and qualification timings average ten batches and twenty passes respectively per page after warm-up.
- Simulation uses the game engine with a controlled clock, ten occupied Growth slots, Run Laps and automatic recovery. Each trial advances 600 ticks of 100 ms without rendering. The table reports median runtime over five runs after warm-up per page. Normal speed covers 600 world seconds and five laps. At 100× the checks require 60,000 world seconds, 80,460 bank seconds within tolerance, 286 laps, 428 rests and Running level 10.
- Interface timings average 25 renders after warm-up and force synchronous layout by reading content height. They exclude painting and network latency. The different button counts and short runtimes explain why a larger workload need not have a higher measured time. No performance thresholds are imposed.

## Index and diagnostic reference

[Catalog indexes](../js/content/catalog.js) and [world indexes](../js/content/world.js) are private maps rebuilt from the validated immutable records at startup. They are never authored or persisted. Group queries return frozen arrays. A missing direct lookup returns undefined. Missing groups are empty. Listing a whole type copies that type's values.

| Query | Meaning |
|---|---|
| `SemitaeContent.get(type, id)`, `list(type)` | Typed identity and enumeration |
| `byPrimary(id)`, `bySecondary(id)`, `byTag(type, id)` | Separate classification and descriptive tag groups |
| `byEffect(id)`, `byRarity(id)`, `contextualSkills(activityId)` | Declared effects, rarity and explicit context bindings |
| `requiredBy(type, id)` | Definitions whose authored rules reference a qualification type, skill, activity or attribute, including nested branches |
| `WORLD.children(id)`, `activitiesAt(id)`, `offeringsAt(id)` | Direct children, distinct base activities and all local offerings at a location |
| `locationsForActivity(id)`, `offeringsForActivity(id)` | Sites and local instances of an activity |
| `skillsForActivity(id)`, `activitiesForSkill(id)` | Base contribution links with positive discovery or XP |
| `skillsForOffering(id)`, `offeringsForSkill(id)` | Effective local contribution links after replacement overrides |
| `offering(id)` | Local profile including separate discovery and XP maps |

Membership does not grant access, satisfy a requirement or create a bonus. Availability remains character-dependent. Two offerings can reuse one activity at the same site. A local replacement can remove every training link while leaving contextual bonuses unchanged.

The [read-only diagnostic command](../tools/diagnostics.mjs) validates current source files and reports relative source files, definition IDs and JSON paths. Source positions stay outside the game bundle so source file reorganization preserves deterministic bytes. Run these commands from the repository root.

```sh
npm run content:inspect -- skill basicSwordsmanship
npm run content:inspect -- activity running
npm run content:inspect -- offering running
npm run content:inspect -- location gwendon
npm run content:inspect -- classification martial
npm run content:inspect -- skill basicSwordsmanship path/to/local-save.json
```

With no save file the command uses a fresh character. A supplied schema 2 JSON file is validated locally. The tool traces every branch, including alternatives normally skipped, and gives numeric observations where available. For example, the fresh character fails the permanent Strength check at `skills/basicSwordsmanship.json`, `/definitions/0/data/insights/50/0/rule/rules/0/rules/1`, with 10 against 20. A failed alternative does not imply that its enclosing OR failed. The trace explains conditions only. Discovery, visibility and selection remain separate. The source inspection command can reveal design details and is excluded from the game. In-game developer diagnostics skip undiscovered exceptional choices. Player hints are unchanged.

## Reproducing the review

Use Node 22 and the locked npm dependencies. The browser scripts require a resolvable Playwright installation and Chrome through `CHROME_PATH`. In Windows PowerShell use `npm.cmd` where necessary.

```sh
npm run check
node tests/skills-browser.cjs
node tests/world-browser.mjs
node tests/skills-content-browser.mjs
node tests/persistence-browser.mjs
npm run benchmark:scale
```

[The index tests](../tests/indexes.test.mjs) compare indexed results against direct scans, change classifications, tags, context and contribution targets, relocate a site, and test source-aware diagnostics. They verify all workload counts and recheck production bundle identity. [The scale benchmark](../tests/scale-benchmark.mjs) emits one JSON line per size with the measured values. Timing is kept separate from correctness checks.

The largest measured costs are compilation, bundle size and initialization. A representative authored catalog and lower-powered devices would give better evidence for any future loading change. This milestone retains the current single-bundle architecture.
