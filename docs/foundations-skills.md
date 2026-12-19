# Foundations · Milestone 6 review

## What changed

The [ten Growth skills](../content/skills/) each have a JSON file. The [manifest](../content/release.json) admits exactly those ten. [Activities](../content/activities/growth.json) reference real skill records. The temporary list of valid contribution targets from Milestone 5 has been removed. Deleting a referenced skill now fails compilation.

The interface uses authored names, descriptions, benefits, hints and choices. The engine still calculates XP, familiarity, effect allocations, fatigue, the level 50 and 75 gates, and mastery at 100. Character slots, discovery state and history remain separate from the catalog. No additional production opportunities or exceptional discoveries were added.

### Classification choices for review

Growth supplied tags but no explicit primary classification. These assignments describe the existing skills only. No secondary classifications or attribute influences were inferred.

| Primary classification | Growth skills |
|---|---|
| Martial | Basic Swordsmanship, Unarmed Combat, Footwork |
| Physical | Running, Conditioning |
| Survival | Gathering |
| Perceptual | Observation |
| Mental | Meditation, Concentration |
| Magical | Mana Sense |

Classifications and tags grant no effects or qualifications. Original tags and presentation order are preserved. The names and permanent IDs remain unchanged.

## Authoring with existing behaviors

1. Start with [Gathering](../content/skills/gathering.json) for a small example or [Basic Swordsmanship](../content/skills/basicSwordsmanship.json) for conditional choices. Add a skill module under `content/skills/` with a permanent ID, name, description, order, primary classification, rarity and discovery threshold. The optional skill requirement controls accumulation of discovery points.
2. List the effects that the skill may use. For an implemented effect, specify the activity and conversion rate in each context. A given effect uses one rate across its contexts. The [effect registry](../content/registries/effects.json) selects the supported handler. An inactive effect may receive points and appear as a future focus but cannot bind to an activity.
3. Supply the protected share explicitly. Each protected, original and refinement distribution must sum to one. Balanced always uses the original distribution. No global protected-share default is applied.
4. Add optional insight paths by gate with a rule, contextual hint and optional hint rule. Each path is an alternative to dedication. Nested `all` and `any` groups can combine current, historical, natural and permanent requirements. The compiler validates every branch.
5. Give each refinement a unique ID within the skill, a name, an explicit exceptional flag and a distribution. Ordinary options may omit qualifications. When supplied, requirements cover both gates. Exceptional options require both gate rules and separate discovery by ID. A discovered option may show its optional hint at a gate before selection is possible. An undiscovered exceptional option shows neither its name nor its hint. The selection handler rechecks eligibility.
6. To connect a skill to training, add its typed reference to the relevant activity contributions. Supply both discovery and XP per world minute. Zero disables that channel. Local offering overrides can replace the contribution list independently.
7. Add the active skill's typed reference to the release manifest, then run `npm run content:build` and `npm run check`. The generated bundle is the only script output. Authoring supported behavior requires no hand edits to JavaScript or HTML.

For new refinement requirements use the stable ID in `choice`. New selections retain both the ID and the displayed choice in development and history. Existing Growth records can still resolve by choice name. No save key or schema version change was needed.

## Numerical preservation

- Gathering keeps 20% inherent effectiveness, Footwork keeps 60% and the other eight skills keep 50%. The original refinable allocation weights remain 50/50 after one selection and 20/40/40 after two.
- [Rarity data](../content/registries/rarities.json) supplies the original eight effectiveness curves. Only Common has dedication targets of 600 and 1,800 effective minutes. No subdivision budgets or new rarity defaults were added.
- A direct comparison with checkpoint `f996f3c` matched 14,600 calculations across ten skills, levels 1–100 and all zero-, one- and two-choice combinations. This exhaustive arithmetic comparison includes combinations outside normal play. Both gates' paths and refinement requirements matched separately.
- The accelerated benchmark produced 60,000 world seconds, 80,460 bank seconds to rounding precision, 286 laps, 428 rests and Running level 10.

## Isolated demonstration

[The sample skill](../tests/fixtures/skills/exampleStride.json) is marked demonstration and lives outside production. [The helper](../tests/skill-sample.mjs) changes only in-memory copies of the manifest and activity sources. Run Laps supplies three discovery points and zero XP per minute. Sword practice supplies zero discovery and seven XP per minute. The normal Skills interface renders both the ordinary and exceptional refinements.

The test sets a discovery record directly to simulate an external discovery source. No instruction, reputation, experimentation or other discovery system was implemented. The exceptional choice requires current Running plus either natural Agility growth or sufficient permanent Strength at level 50. At level 75 it checks the recorded first refinement by ID.

| Check | Coverage |
|---|---|
| `npm run check` | Bundle freshness, baseline, all Node tests, invalid content, staging safeguards and accelerated benchmark |
| `node tests/skills-browser.cjs` | Original Growth interface, mobile layout, skill development and saves |
| `node tests/world-browser.mjs` | Gwendon and isolated local activity offerings |
| `node tests/skills-content-browser.mjs` | Discovery, acceptance, hidden and unqualified states, preview, selection and reload |

Browser checks use Playwright and Chrome as in [the baseline](foundations-baseline.md). The isolated checks serve a test bundle to a fresh browser context without writing it into the game.

Milestone 6 stops at local review. No push or production deployment is part of this checkpoint.
