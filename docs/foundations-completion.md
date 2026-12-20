# Foundations final acceptance · v0.0.6.1

**Recommendation — ready for Matthew and Awenor’s release decision.** Local verification passed. Approval, publication and public-origin checks remain pending. No push, deployment or Diversity implementation occurred.

[Release notes](../CHANGELOG.md) · [Player and project overview](../README.md) · [Authoring guide](content-authoring.md) · [Active definitions](content-reference.md) · [Release verification script](../tests/foundations-release.mjs)

## Outcome and boundaries

Foundations moves Growth's existing game into a validated content pipeline. One manifest selects 190 definitions across 20 modules. Those comprise 164 registry records, ten Common skills, six activities and ten location records including Gwendon. Five of its nine sites are available and four remain locked. The settlement has no parent or invented political affiliations. The candidate preserves the approved Milestone 9 game scripts, styles and 33,016-byte bundle.

The intentional player-facing changes since Growth are the name Gwendon, the separate Foundations save, restored location and interrupted sessions, and safer handling of unavailable or unreadable storage. Manual pause persists. Temporary acceleration still returns to normal on reopening. Time away adds to the Time Bank. Existing skill IDs, numerical rules and discovery opportunities remain in place.

**Milestone 10 corrections.** The public pages still identified Growth. The README described schema 1, lost sessions and a superseded next release. Updated the local landing page, play page, metadata, game header, footers, Principles footer, README and unreleased changelog. Historical Growth entries remain intact. The previous ignored local staging directory matched Milestone 3 output. It was refreshed from a clean build after checking its files against that checkpoint. No gameplay defect requiring a balance, engine or persistence change was found.

## Traceability matrix

M1 was a design consultation. Its rows derive from the approved review directions, including the catalog review and final clarifications. The earlier milestone reports are historical snapshots. In particular, their example schemas and save behavior describe the stage reached then. Use the current guide and generated reference for authoring.

| Requirement | Implementation or decision | Verification evidence | Status |
|---|---|---|---|
| 1A. Separate authoring, engine, state and presentation | Typed modules, compiler, runtime views, character factory, history, persistence and UI have separate responsibilities | M3–M9 checks below and staged game | Pass |
| 1B. Scale modular content on static Pages | Validated JSON, explicit manifest, deterministic classic script and private indexes | Three exact M8 workloads repeated at M10 | Pass |
| 1C. Long-lived references and extensible world | Typed IDs independent of paths, names or parent depth. No fixed kingdom or region | Relocation, rename and save reload tests | Pass |
| 1D. Independent facts, geography, ownership, travel and future systems | Containment drives the directory only. No automatic politics, travel, discovery, Codex or shared capability registry | World definitions and schema review | Design boundary preserved |
| 1E. Pre-alpha compatibility and balance | Separate schema 2 slot. Per-skill protected shares, independent channels, stable identities and no 40/60 default | M6 and M7 comparisons below | Pass |
| 2A. Freeze Growth behavior and numerical expectations before migration | [Baseline](foundations-baseline.md), [frozen expectations](../tests/growth-baseline.json) and simulated clock | Original expectations match `b8b4b5b`. Direct comparison to Growth `9583000` below | Pass |
| 2B. Repeatable load and deliberate drift detection | [100× benchmark](../tests/growth-benchmark.cjs) and isolated 4→5 SP mutation | Accepted result repeated. Running and fatigue tests rejected the mutation | Pass |
| 3A. Strict modular validation and diagnostics | [Schema](../schemas/content.schema.json), [compiler](../tools/compiler.mjs), typed references and source paths | [Content tests](../tests/content.test.mjs) reject malformed input, duplicate keys, missing fields, invalid references and cycles | Pass |
| 3B. Reproducible compilation and readiness | Active status and [manifest](../content/release.json) must agree. No automatic inclusion | Reordered sources and repeated builds match. Draft, approved, synthetic and demonstration exclusions exercised | Pass |
| 3C. Independent files and static delivery | Linked modules, generated browser script, no runtime network fetch for content | [Pipeline review](foundations-content.md), file-based browser tests and staged subpath | Pass |
| 4A. Shared registries and separated meanings | Nine classifications, 88 tags, 12 attributes, eight rarities, eight tiers, 25 effect IDs and 14 qualification types | [Registry contracts](../tools/registries.mjs), [registry tests](../tests/registries.test.mjs) and [M4 decisions](foundations-registries.md) | Pass |
| 4B. Independent primary, secondary, descriptive and mechanical relationships | Tags confer no bonus or equivalence. Seven existing effect IDs map to four modifiers. Eighteen remain inactive | Invalid binding and influence tests, context and tag scans | Pass |
| 4C. Nested rules and distinct evidence sources | [Evaluator](../js/requirements.js) separates current, natural, permanent and historical inputs | Nested alternatives, missing arguments, invalid IDs, archived skill and all 800 rarity values | Pass |
| 4D. Failure cannot fall back to a stale bundle | Verification precedes upload. Staging recompiles even when run alone | CLI failure cases, missing registry and stale-output tests, M10 staging checks | Pass locally |
| 5A. Name Gwendon and preserve sites and availability | [Settlement](../content/world/gwendon/settlement.json), [sites](../content/world/gwendon/places.json) and [activities](../content/activities/growth.json) | Original names, five accessible and four locked, all six activities verified | Pass |
| 5B. Independent location files, reuse and overrides | Local offering IDs resolve distinct profiles. Duration, stamina and contribution replacements are local | [World tests](../tests/world.test.mjs) and [browser exercise](../tests/world-browser.mjs) compare two local offerings and the original | Pass |
| 5C. Rename, relocate and display without HTML edits | Parent and offering indexes drive the interface | [M5 review](foundations-world.md), moved site, return navigation and interrupted recovery | Pass |
| 6A. Author skills, independent discovery and XP | [Ten modules](../content/skills/), contribution channels and registered effect handlers | [Skill tests](../tests/skills-content.test.mjs) exercise discovery-only and XP-only activities | Pass |
| 6B. Ordinary and exceptional options, hints and nested eligibility | Separate discovery facts, contextual hints, gate rules and selection recheck | [Skill browser](../tests/skills-content-browser.mjs) verifies hidden, discovered, unqualified, qualified, selected and reloaded states | Pass |
| 6C. Preserve effectiveness, dedication, refinement and mastery | Explicit original shares and weights. Skills UI reads authored options | [M6 report](foundations-skills.md), Growth parity and all gate checks | Pass |
| 7A. Round-trip development, resources, discovery, time, location and activity state | [Schema 2 codec](../js/persistence.js) stores IDs and current cycle inputs. Rehydrates from the authoritative catalog | [Persistence tests](../tests/persistence.test.mjs) include nested sleep and recovery, expiring bonus and renamed references | Pass |
| 7B. Permanent history without independent power | [History](../js/history.js) records highest levels, unique refinement facts and first mastery. Active slots supply benefits | Removed-skill fixture retains qualifications with zero independent bonus. Journal and Log cleared | Pass |
| 7C. Bounded routine history and safe failure | Counters, rolling sleep intervals, 50-entry Log and separate Journal. Save validation and stale-write checks | 100,000 completions, corrupt and incompatible inputs, quota failures and cancellation in [browser checks](../tests/persistence-browser.mjs) | Pass |
| 8A. Indexed retrieval and bidirectional links | [Catalog](../js/content/catalog.js) and [world](../js/content/world.js) derive typed groups, contexts, dependencies, parents, contributions and effective offerings | [Index tests](../tests/indexes.test.mjs) compare independent scans and rebuild after additions, rename, relocation and relationship changes | Pass |
| 8B. Actionable inspection | [Local diagnostics](../tools/diagnostics.mjs) reports file, ID, path, actual values and branch results | Valid and failing qualifications, rejected references, fresh and saved character traces | Pass |
| 8C. Measure before optimizing | [Workloads](../tests/scale-workloads.mjs), [benchmark](../tests/scale-benchmark.mjs), non-mutating counter reads | Exact workloads, comparison and browsing results below | Pass |
| 9A. Document creation, edits, approval and review | [Guide](content-authoring.md), [three modules](../authoring/templates/) and four derived fragments | [Authoring tests](../tests/authoring.test.mjs) exercise all seven templates and JSON-only edits | Pass |
| 9B. Authoritative references, inspection and controlled publication | [Generator](../tools/reference.mjs) uses validated records and compiler fields. [Plan](../tools/authoring.mjs) selects only explicit IDs in memory | Generated reference and bundle freshness checks, missing dependencies and unpublished status tests | Pass |
| 9C. Integrated design-to-play example | [Practice Court example](../tests/authoring-browser.mjs) replaces only the bundle in a disposable context | Local drill, discovery, XP, nested gate, ordinary option, exceptional selection and save reload | Pass |
| 10A. Consolidated audit, integrated verification and scale comparison | This report, unchanged regression suites and new release-only checks | Results below | Pass |
| 10B. Version, documentation, staged content and save separation | Three public pages, README, changelog, clean staging and two distinct storage keys | 26 files checked against source. Three staged playthrough widths | Pass locally |
| 10C. Handoff and approval boundary | Checklist and starting conditions below | No publication or subsequent development | Awaiting human release decision |

**Local checkpoints:** M2 `b8b4b5b`, M3 `6df9699`, M4 `1f1df83`, M5 `f996f3c`, M6 `700c2e0`, M7 `729c994`, M8 `2a0b04f`, M9 `dc52a64`. M10 remains a working-tree review package.

## Regression and integration evidence

- **146 Node tests passed, zero failures or skips.** Validation, deterministic compilation, document freshness, authored examples, malformed inputs, compiler failures, save handling and the Growth benchmark passed. No existing test or assertion was edited in M10.
- **Direct numerical comparison.** The release audit loads the original and candidate engines in separate contexts. It compares all ten skills at levels 1–100 across zero choices, every first choice and every ordered pair, including repeats. All 14,600 effect results, 20 sets of gate paths and option rules, 800 level/rarity budgets and 99 XP costs matched. The arithmetic sweep deliberately includes configurations outside normal play. Eligibility is tested separately. Footwork retains 60% inherent, Gathering 20% and the other eight 50%. Common dedication remains 600 and 1,800 effective minutes.
- **Negative control.** In temporary copies, increasing the base cost of Run Laps from 4 to 5 SP caused two unchanged baseline tests to fail in both M2 and M10. The M10 mutation was made in JSON and compiled before testing. No change reached the working game.
- **Five existing browser suites passed.** Original Growth play and narrow skill cards, world relocation and local recovery, authored skill discovery and gates, persistence failures and the authoring demonstration. The example uses two local cycles to discover Practice Cadence, then earns 7 XP. Developer controls set level 50 and natural Agility. The test supplies a discovery fact and verifies the 1.875% speed option, the Rhythm qualification and reload. No new discovery producer exists.
- **Integrated staging check passed.** A clean temporary project validated and rebuilt twice, matching the approved bundle each time. Reclassifying an active input as demonstration or synthetic prevented staging. Replacing the bundle with stale bytes also failed. The clean stage contained three HTML pages, three stylesheets and 20 scripts, including the approved in-game developer panel. The script and style bytes match M9 after normalizing checkout line endings. The bundle matches exactly. No source modules, test files, design references, authoring utilities, package files or synthetic catalog shipped in that directory.
- **Additional staged browser checks passed** at 1280×900, 375×800 and 390×800 using a simulated Pages project subpath. The test followed landing → Principles → landing → game, checked version text and horizontal layout, seeded an old Growth slot, created a new character, checked Gwendon, discovered and accepted Basic Swordsmanship, saved and reloaded. Ten complete cycles and 15 seconds of the new cycle survived in the Training Yard with pause intact. The old slot was byte-identical. There were no page errors or failed requests.

## Scale and persistence

Measured on Windows x64 10.0.26300, Intel Core i9-12900KF, 24 logical processors, 16 GiB reported RAM, Node 22.14.0, Playwright 1.62.1 and headless Chrome 159.0.8154.112. The [M8 methodology](foundations-indexes.md) and [M9 comparison](foundations-authoring.md) apply. Workload counts include Growth. One relationship is one explicit parent, offering, contribution, replacement contribution or effect context. A qualification is one complete root tree. Timings are measured medians, with batches and warm-ups as documented in M8. Intermediate phase medians do not necessarily sum to the median total.

| M10 workload or measurement | Small | Medium | Large |
|---|---:|---:|---:|
| Skills / activities / locations | 100 / 250 / 25 | 500 / 1,500 / 150 | 1,000 / 5,000 / 500 |
| Relationships / qualifications | 1,000 / 250 | 10,000 / 2,500 | 50,000 / 10,000 |
| Leaf predicates | 744 | 7,494 | 29,994 |
| Parse, validate, resolve and order (ms) | 33.74 | 141.84 | 433.80 |
| Emit canonical script (ms) | 8.84 | 56.64 | 182.24 |
| Total compilation (ms) | 42.58 | 198.48 | 618.62 |
| Bundle bytes, identical M8–M10 | 321,616 | 2,388,089 | 9,271,442 |
| Catalog / world / skill initialization (ms) | 8.0 / 2.5 / 0.5 | 25.5 / 11.8 / 1.5 | 64.1 / 39.0 / 2.5 |
| Total initialization M8 → M9 → M10 (ms) | 12.1 → 10.4 → 11.2 | 44.0 → 46.3 → 39.5 | 107.2 → 100.3 → 105.2 |
| Retained JS heap delta (bytes) | 971,268 | 4,737,556 | 14,674,884 |
| 100,000 mixed indexed lookups (ms) | 1.30 | 1.78 | 2.11 |
| Full qualification pass (ms) | 0.175 | 1.235 | 3.960 |
| Simulation 1× / 100×, 600 ticks (ms) | 0.4 / 5.0 | 0.4 / 4.5 | 0.3 / 4.0 |
| Layout of ten cards / one site (ms) | 1.724 / 1.880 | 1.792 / 1.236 | 2.140 / 1.228 |
| Save before / after all-site browsing (bytes) | 5,289 / 5,289 | 5,289 / 5,289 | 5,289 / 5,289 |
| Save with simulated activity and discovery data (bytes) | 22,905 | 125,214 | 369,356 |

**Interpretation.** No sustained scale regression emerged against M8 or M9. The large lookup batch rose from 1.80 to 2.03 to 2.11 ms. Monitor this small absolute difference. Large initialization remained between prior results and retained heap stayed near 14.7 MB. Populated save sizes matched M8 and M9 exactly. They reflect one second logged and discovery processed per synthetic activity. Routine completion counts grow by digits, while real skills, milestones, discoveries and presentation history can grow the save. This does not establish an upper bound for a long-lived character.

**Separate engine timing concern.** Four alternating runs of the Node benchmark on the same desktop yielded M2 run medians of 13.12, 12.76, 12.76 and 13.45 ms versus 19.91, 30.74, 20.09 and 19.55 ms for M10. Both used 11 timed repetitions per run. The median of those medians increased from 12.94 to 20.00 ms per 600 ticks. In a further same-machine Chrome comparison with identical fixture setup, four run medians ranged from 3.3–6.5 ms for M2 and 3.6–4.4 ms for M10. The browser ranges overlap. All runs produced 60,000 world seconds, 80,460 bank seconds within floating-point tolerance, 286 laps, 428 rest cycles and Running level 10. Track the Node cost and profile on target devices before changing the engine.

The measurements exclude network delivery, browser script parsing before execution, painting and peak process memory. The lookup batch consumes presence and group lengths. Evaluating every returned record costs more. Scale tests exercise ten owned Growth skills, not a thousand simultaneous skills. Narrow desktop viewports and touch emulation do not represent physical mobile performance, browser eviction, device sleep or iOS background lifecycle behavior.

## Responsibilities and handoff

1. **Author and approve.** Use the [guide](content-authoring.md) to map the design to existing classifications, tags, activity rates, qualifications and effects. Keep draft and approved definitions out of the manifest. Inspect and play a trial in memory. Only separately authorized active definitions enter [release.json](../content/release.json). Human approval is recorded outside the compiler.
2. **Build and index.** Validate every module against the [schema](../schemas/content.schema.json) and registry contracts. Compile one deterministic script. The catalog and world indexes derive read-only relationships. The [generated reference](content-reference.md) is a review output, never an engine input.
3. **Simulate and persist.** Activities select local profiles. Character slots supply bonuses. Discovery, progression and qualifications have independent inputs. [Persistence](foundations-persistence.md) records current state, cycle snapshots, accomplishments and presentation separately. A viewed location is independent of an active offering. No independent persistent world-state database or knowledge record exists.
4. **Present and diagnose.** Pages use ordinary deferred scripts. The local inspection tool may reveal exact design rules. In-game exceptional discovery, hints, eligibility and selection stay separate. Diagnostics never grant qualifications.

**Active vs reserved.** Training, efficiency, speed and recovery are operating effect handlers. Inactive combat and sensory allocations can be described and displayed but supply no corresponding gameplay. Exceptional refinement evaluation works with an existing discovery fact. No production exceptional discovery source is introduced. Historical checks for merger and evolution events have no event producers. Geographic containment is separate from travel and ownership. The supported local overrides are duration, stamina and contribution lists. Future risk, resource, difficulty and access models remain unimplemented.

**Known compromises.** The single static bundle includes all active definitions. Hidden options are a presentation policy, not confidentiality. The Journal retains milestones, while the recent System Log is bounded. Browser storage is origin-specific and can be cleared. The stale-write guard is not synchronization or backup. Save validation cannot prove gameplay authenticity. Growth-specific acceptance assertions and this release snapshot deliberately pin counts and original assets. Historical milestone reports may describe superseded schemas. Use the current code, guide and generated reference for new work.

**Diversity starting conditions.** Obtain release approval and separate authorization to begin. Consolidate the 60 proposed Common skills, 11 design classifications and Gwendon profile into an authoritative design catalog. Reconcile it with the nine registered classifications, current skill IDs, saved references and inactive handlers before drafting content. Plan the approved future identity changes separately. Keep Mana Sense pending Magical review. Review future protection defaults and any save reset policy explicitly. Retain this Growth baseline and add separately approved expansion expectations. Repeat realistic authored workloads, accumulated saves and physical phone checks before considering more infrastructure. No expanded definitions or additional settlement lore are present here.

## Release checklist

- [x] Existing test suites, direct Growth comparison, deliberate drift test, clean builds, synthetic workloads and local staged smoke tests passed.
- [x] Release candidate labels, unreleased notes, separate save notice, active catalog and public asset inventory verified.
- [x] Reviewed the deployment workflow. Checking and staging precede artifact upload. Deployment depends on verification. Local tests did not run GitHub Actions.
- [ ] Matthew and Awenor approve the candidate. Recommended manual check on a physical phone with a disposable profile: inspect the version and layout, play through a discovery, pause during recovery, background and reopen, and check the Time Bank and restored session. Avoid clearing browser data.
- [ ] Only after authorization, finalize release wording and date, commit the approved package and publish through the normal workflow. A push to main triggers Pages.
- [ ] After publication verify the public project URL, version, cache refresh, linked assets, save separation and phone behavior. Check a fresh profile and an existing Growth origin. Do not import or delete Growth data.
- [ ] Start Diversity only under separate authorization.

### Reproduce locally

Use the [browser prerequisites](content-authoring.md) and a full local Git checkout for the historical comparison. The release audit runs the staging tool in a temporary directory. It does not deploy or require an existing repository-root staging directory.

```sh
npm run content:validate
npm run check
node tests/skills-browser.cjs
node tests/world-browser.mjs
node tests/skills-content-browser.mjs
node tests/persistence-browser.mjs
npm run content:demo
npm run benchmark:scale
node tests/foundations-release.mjs
```

The additional paired historical timings and mutation experiments above were one-off local controls. The commands reproduce the standard benchmark, direct numerical comparison and staging checks.
