# Foundations · Milestone 7 review

## Opening the local game

Foundations uses schema 2 in the local storage slot `semitae-vitae.foundations.v2`. On first opening this build, create a new test character. The earlier `semitae-vitae.growth.v1` slot is left untouched. The game does not import it. Growth saved a flat character without the current cycle, interrupted recovery chain or visited location. The new format requires those sections and separates permanent accomplishments from narrative entries. No previous save is deleted automatically.

The release label and content schema are independent of the save schema. All saves remain local to the browser and origin.

## What persists

| Section | Contents |
|---|---|
| Header | Schema version and last successful save timestamp |
| State | Identity, viewed location ID, attribute sources and effort, free points, resources, slots, XP, familiarity, breakthroughs, refinement selections, discovery queues and preferences, clocks, fatigue, rest benefits, sleep intervals and recovery controls |
| Accomplishments | Activity counters and world seconds, first completed activity, highest skill levels, unique refinement facts, first mastery and its refinement and ancestry snapshot |
| Session | Active and suspended cycles, partial sleep, status text and cycle progress |
| Presentation | Journal milestones and the most recent 50 System Log entries |

[Character creation](../js/character.js) and [persistence](../js/persistence.js) are separate from the interface. The codec reconstructs the runtime fields used by Growth. Definitions remain in the content catalog. Each selection stores a refinement ID scoped to its skill. Names resolve from current content when reading. Narrative text stays as originally written.

A cycle references one activity and offering. Its effective duration, cost, recovery rate and training modifier are fixed at cycle start. Persisting those four numbers prevents repricing a partially completed cycle when a benefit expires. The current offering supplies its label, location, base contributions and other definition data. Later cycles use normal Growth calculations. The viewed location can differ from the activity location.

Reload restores unfinished activities, recovery and sleep. Time spent away credits the Time Bank under the existing cap. It does not simulate unattended progress. Manual pause persists. Growth's temporary acceleration still returns to normal speed on reopening. A pending discovery continues to block simulation until resolved.

## Permanent history

[History recording](../js/history.js) keeps one highest level per skill, one first mastery snapshot, and one fact per distinct gate and refinement ID. The current slot retains its own selections and breakthrough details. A repeated activity increments counters and elapsed world seconds without adding per-cycle history. The first completion has its own fact. Sleep intervals are merged and pruned for the rolling daily allowance.

Historical requirements consult accomplishments. Current requirements and mechanical benefits consult occupied skill slots. A Journal entry cannot establish mastery, change its timestamp or create a qualification. Clearing narrative entries does not revoke accomplishments. The removal example exists only in a test fixture. No skill consumption, merger or evolution operation was added.

Exceptional discovery remains a per-skill set of IDs. Loading a discovery does not grant qualification or make a selection. Hint and visibility rules remain unchanged.

## Failure handling

The codec validates the complete snapshot before replacing local storage and before installing loaded state. Checks include required sections, numeric ranges, slot uniqueness, archive consistency, supported IDs, timestamps, activity and offering agreement, and recovery relationships. This checks data integrity and consistency, without claiming tamper detection.

An incompatible or unreadable Foundations save blocks creation and autosaving. The creation screen offers a retry by reloading or explicit deletion with confirmation. Cancelling preserves the data. If reading storage is blocked, deletion is unavailable. A failed write leaves the previous save in place. Before saving or deleting, the game compares the stored value to the last one it read or wrote to catch changes from another tab. This is a stale-write check, with no multi-tab synchronization.

## Verification

Run `npm run check` and the browser scripts below with Playwright and Chrome available.

| Check | Evidence |
|---|---|
| [Persistence tests](../tests/persistence.test.mjs) | Full state round trip, stable IDs across renamed and relocated content, invalid data rejection, expired bonus, nested recovery, independent discovery and historical qualifications after isolated removal |
| `node tests/skills-browser.cjs` | Original Growth interface, pending discovery, saved progression, mastery and restored activity |
| `node tests/world-browser.mjs` | Local offering behavior and geographic relocation |
| `node tests/skills-content-browser.mjs` | Independent skill discovery, exceptional visibility, qualification, selection and reload |
| `node tests/persistence-browser.mjs` | Browser reload through sleep and automatic recovery at an isolated location, interrupted writes, unavailable storage, incompatible and damaged saves, cancel and confirm deletion |

Two earlier expectations changed intentionally. The browser now expects the paused ten-cycle sword practice session to survive reload. The previous legacy mastery test now verifies that an archived timestamp survives conflicting Journal text and does not replay a notification. An additional test verifies that a fabricated Journal milestone cannot supply the original mastery time.

The compactness test records 100,000 completions. After the first one, the serialized size increase is limited to the extra counter digits. The recovery test compares the final serialized state with uninterrupted execution. All demonstration content stays outside the production manifest.

Milestone 7 is a local review package. No deployment or production catalog change is included.
