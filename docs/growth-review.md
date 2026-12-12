# Growth review for Matthew

Use a fresh browser profile for testing. Progression tools edit and save the current character immediately. Open the local game.html in that profile. Use the view toggle and expand Progression Test Tools to grant skills, set levels and change dedication. Edits stop training.

## Manual acceptance pass

- [ ] Practice until a skill appears. Decline it, toggle rediscovery off and on, then accept it. Check the slot count, empty slots, System Log and Journal. Fill all slots and check that no skill is overwritten.
- [ ] Open two cards. Start training, return to Skills, open both and let a level change occur. Confirm the cards stay open while XP advances. Try keyboard activation and a narrow window.
- [ ] Set Basic Swordsmanship to 49 and use the near-level XP control. Train to 50. Check the barrier and confirm Footwork can keep advancing. In Player View look for narrative hints and dedication only. Inspect the exact rules in Dev View.
- [ ] Set dedication to 599.75, then 600. Confirm Balanced becomes available. Grant Footwork at level 25 to qualify for Precision. Select Precision and inspect the inactive focus and unchanged training and stamina bonuses.
- [ ] Set the same skill to 75. Test 1,799 and 1,800 effective minutes. Raise Footwork to 50, then repeat Precision. Check the two choices in the development path. Reaching the barrier alone must leave the previous specialization intact.
- [ ] Try Gathering at 50 and 600 dedication. Quick Collection should preview +3.7% action speed and +0.3% stamina efficiency in Specialization, alongside +1% inherent stamina efficiency. Check Gather Fallen Branches for +1.3% total efficiency with no other relevant skills.
- [ ] Set a refined skill to 99, use near-level XP and train. Check for one mastery notification and Journal milestone. Continue training, save and reload twice. Confirm no new skill XP, duplicate milestones or missing choices.
- [ ] Allocate a point, train for natural growth, exhaust stamina, observe automatic recovery and sleep. Try time acceleration until the Time Bank empties. Check the Journal and recent System Log again.
- [ ] Switch back to Player View. Verify developer diagnostics disappear. No undiscovered exceptional choice should appear.

## Implementation notes

The original rarity and level formula determines total points. Each profile in js/effects.js reserves its own inherent fraction. Each distribution is normalized before spending points. Activity bindings convert points into percentages so unrefined actions keep their previous rates. A binding can apply to several activities. Unbound effects remain inactive. Gathering and Conditioning have active tradeoffs. Other choices record future specializations. Splits, new focus names and distributions are provisional.

The character archive keeps the highest level, refinement records and first mastery per skill ID. Older level-100 Journal entries supply mastery time when available. Without an entry, migration uses the character's age and world time at load. Developer rewinds reset current choices but preserve historical achievements. Existing saves cannot reconstruct history they never recorded.

Only Common dedication thresholds were defined in the original game. Exceptional choices require discovery and a separate rule. No new discovery content, merger or evolution mechanics are included.

## Repeating the checks

Run `node --test tests/growth.test.cjs` from the repository root. The optional `node tests/skills-browser.cjs` check uses Playwright and Chromium in an isolated browser profile. Set CHROME_PATH to use an installed Chrome executable. The game itself has no new dependencies.
