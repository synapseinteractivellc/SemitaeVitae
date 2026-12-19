# Foundations · Milestone 5 review

## Gwendon on screen

The landing page and game metadata introduce Gwendon. The village tab and starting heading show the settlement name, and return buttons identify their parent by name. The internal Village tab key is unchanged. These are presentation changes.

## Gameplay and identity

[Gwendon](../content/world/gwendon/settlement.json) is the starting directory. Its permanent ID is `gwendon` and its parent is null. No region, kingdom, ownership, history or population is assigned. The settlement adds no playable destination. [The nine original sites](../content/world/gwendon/places.json) retain their display order, with five available and four locked.

| Site | Growth activities |
|---|---|
| Village Square and General Store | None |
| Training Yard | Practice Swordsmanship, Practice Unarmed Strikes, Run Laps |
| Woodlands | Gather Fallen Branches |
| Your Home | Meditate, Rest |
| Library, Blacksmith, Herbalist and Outskirts | Locked |

The directory groups locations by parent ID at any depth. Containment controls where the interface lists a place. It grants no travel connections, ownership, discovery or inherited availability. Those systems remain separate. Each location states its availability explicitly. Existing optional requirements are checked independently of tags.

[Six activity definitions](../content/activities/growth.json) supply the original numerical inputs. The engine still applies the Growth formulas. The ten skill definitions remain in JavaScript. For now, the compiler recognizes those ten IDs as contribution targets and a test compares them to the live skill list. Skill migration is deferred.

## Authoring a location

1. Create a location JSON module under `content/world/`. Give the place a permanent ID independent of name and path. Set its description, parent reference, display order, availability and offerings. Parent files never enumerate their children.
2. Give every offering a globally unique ID and reference an activity by ID. The six original offerings retain their activity IDs as the default keys used by Growth, including automatic recovery.
3. Omit overrides to use the original activity. A local override may specify duration in world seconds, stamina cost or a replacement contribution list. Each entry requires separate discovery and XP rates per world minute, including explicit zeros. An empty list removes both channels. No other overrides are supported in this milestone.
4. For approved publication, use a game module with active status and add the typed location reference to [the manifest](../content/release.json). Run `npm run content:build` and `npm run check`. The interface lists the new place and its offerings from the bundle. No parent, HTML or gameplay code edits are needed.

A running session keeps its offering ID through recovery and sleep. Activity statistics, familiarity and historical records still use the underlying activity ID. Renaming or moving a location requires changing only its name or parent field.

## Isolated acceptance checks

[The annex](../tests/fixtures/world/annex.json) is a demonstration module outside production. [The test helper](../tests/world-sample.mjs) admits it only to an in-memory copy of the manifest. The browser serves the original interface with that test bundle and blocks external requests.

- `npm run check` covers the Growth baseline, benchmark, registries, compiler, staging safeguards and [world tests](../tests/world.test.mjs).
- With Playwright and Chrome available as in [the baseline](foundations-baseline.md), run `node tests/skills-browser.cjs` for the original game and `node tests/world-browser.mjs` for the isolated example.
- The example first appears under Gwendon, then under Training Yard with a different display name and unchanged IDs. Both runs exercise navigation and starting the same activity through distinct offerings.
- The local lap costs 1 SP and lasts 60 world seconds. The other two offerings retain 4 SP and 120 seconds. The local cycle awards 7 Running XP and 3 Footwork discovery points in the controlled test. It resumes after recovery and sleep.

No demonstration locations or overrides are included in the production bundle. No save key, schema, release version or deployment setting changes.
