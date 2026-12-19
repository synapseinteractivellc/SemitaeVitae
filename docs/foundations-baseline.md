# Foundations · Milestone 2 review

The reference is Growth v0.0.5, commit `9583000`. This package tests the released game before content migration. The game and its public version are unchanged.

## Repeat the review

From the repository root with Node 22, run the following commands.

```sh
node --test tests/growth.test.cjs tests/growth-baseline.test.cjs
node tests/growth-benchmark.cjs
node tests/skills-browser.cjs
```

The first two commands use Node's built-in modules. The browser check requires Playwright and Chromium, or CHROME_PATH pointing to Chrome. It opens game.html directly in isolated browser contexts and creates temporary characters. It never needs a personal save.

Expect 24 passing Node tests, repeatable benchmark outcomes and “Browser checks passed”. The clock in the Node tests is simulated. Browser tests exercise the actual startup, interface and browser storage.

## Numerical reference

[Growth baseline](../tests/growth-baseline.json) contains frozen test expectations extracted from the release. The game never reads this file. Avoid regenerating it from a migrated build. Investigate discrepancies against the release before updating expectations for any approved gameplay changes.

- The ten skills retain their Growth names and IDs. The protected share is 60% for Footwork, 20% for Gathering and 50% for the other eight. The approved 40% authoring default is for future content.
- Inherent, original and choice weights are fractions of their respective pools. Level 100 benefits are fractional action modifiers. For example, 0.06 means +6%. Tests cover all 32 first choices and 104 ordered pairs, including repeats, independently of eligibility. Separate tests check qualification and selection.
- Rarity budget arrays correspond to levels 1, 50, 75 and 100. XP array index zero is the cost of advancing from level 1 to 2. No level-up cost is needed after mastery.
- Duration is in world seconds. Stamina cost is per cycle and recovery is per world minute. Discovery, XP and attribute effort use nominal completed minutes. Discovery and XP are recorded separately even though Growth shares one rate table. Familiarity uses 300 minutes for the half-rate point, with floors of 20% for practice and 0.1% for gathering. Rest grants no progression.
- Relevant training affects owned skill XP, natural effort and dedication. Discovery receives the fatigue modifier independently. Quicker gathering still credits the full base cycle. Natural increases cost 200, 2,400 and 9,000 additional effort.
- Common breakthroughs require 600 and 1,800 effective minutes through dedication. Swordsmanship also has alternate paths. Fractional effort persists while cards show completed minutes.

## Character scenarios

| Scenario | Expected behavior |
|---|---|
| Fresh Red Human | Ten empty slots. Five available village locations, four locked, six actions across three locations. |
| Accelerated sword practice | First discovery stops play at 600 world seconds. At 10× the bank spends 54 seconds. Two declines suspend rediscovery. |
| Paused browser save | Pending discovery survives reload. A second reload preserves rediscovery settings, 599.75 dedication, XP, familiarity, allocation and activity statistics. Sessions end on reload. |
| Refined and mastered character | The skill path and mastery history persist. Mastery awards no extra power and produces one milestone. |
| Exhausted runner | Stamina recovery resumes running. Automatic sleep uses no bank time. Full Red sleep grants a 20% initial stamina discount. |

These are repeatable scenarios, not a compatibility requirement for old saves. The reference tests use the current script loader and some existing engine APIs. Adapt the test harness when those interfaces change, keeping expected gameplay outcomes fixed.

## Performance reference

The benchmark runs the simulation without rendering or disk access. A Red character owns all ten skills, starts running with automatic recovery and spends 600 simulated 100 ms ticks at developer 100×. Each run must produce 60,000 world seconds, 80,460 bank seconds remaining, 286 laps, 428 rest cycles and Running level 10. Bank comparisons allow a millionth of a second for accumulated floating point error.

On Windows x64 with Node 22.14.0, two local runs of 11 timed samples after warm-up gave medians of 13.09 ms and 19.76 ms per simulated minute. These are comparison measurements. Compare repeated runs on the same machine under similar load. Only gameplay outcomes gate the benchmark. This does not measure browser frame rate or future catalog scale.

## Review boundary

This milestone covers released behavior only. Location authoring, new skills, ID changes, the new protection default, content compilation and save redesign are deferred. No deployment is required for review.
