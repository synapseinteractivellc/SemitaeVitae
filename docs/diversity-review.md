# Diversity completion review

**v0.0.6.2.6 — Into the Wilds · December 21, 2026**

This is a design review of the implemented game. The release closes the major content expansion. Balance remains provisional. No Resonance work is included.

## Playable scope

53 of 60 foundational Common skills are discoverable across 10 of 11 classifications. Nine classifications have their full planned count. Counts below use primary classifications only.

| Classification | Playable | Planned |
|---|---:|---:|
| Martial | 9 | 9 |
| Physical | 12 | 12 |
| Mental | 3 | 3 |
| Perceptual | 3 | 3 |
| Survival | 3 | 3 |
| Gathering | 9 | 9 |
| Magical | 4 | 4 |
| Crafting | 8 | 8 |
| Social | 0 | 6 |
| Soul | 1 | 1 |
| System | 1 | 2 |

Concealment and the six Social skills (Persuasion, Bartering, Deception, Intimidation, Etiquette and Leadership) await supporting systems. Stealth is a separate playable skill. Spiritual is a tag. Meditation remains Mental.

The catalog contains 141 activity configurations, 149 offerings including Inventory examination and local duplicates, 62 stackable item types and four wildlife records. Of 29 locations, Gwendon is the directory, 26 are accessible destinations and two are locked (Outskirts and Deep Woodlands). Village Square and General Store have no activity tiles. Training Yard is a directory for four training areas.

The [generated reference](content-reference.md) lists [every location and route](content-reference.md#locations), [offering](content-reference.md#local-offerings), [configuration and prerequisite](content-reference.md#practice-selections), [item and fact](content-reference.md#items), [recipe](content-reference.md#production), [activity-specific XP, discovery, costs and effort](content-reference.md#activities) and [effect context](content-reference.md#skill-effects-and-contexts). Each entry links to the source definition.

| Area | Implemented activities and connections |
|---|---|
| Working Village | Iron Mine supplies iron, stone and labor practice. Blacksmith smelts and forges components and weapons. Exercise and lifting complement physical work. |
| Living Woodland | Woodlands and Logging Grounds feed carpentry, handles and weapon production. Trails, Riverbank and Herbalist provide exploration, fishing, herbs, prepared herbs and foraged ingredients. |
| Body and Blade | Martial Yard, Archery Range, Exercise Yard and Obstacle Course offer selectable drills, conditioning and obstacle practice. Riverbank supports swimming and Trails supports silent movement. |
| Mind and Mana | Library offers 18 study configurations and rehearsal. Listening, mana exercises, infusion, Temple practice, home recovery and Inventory examination train distinct skills. |
| Village Artisan | Wheat to flour to bread. Fiber to thread to cloth to clothing. Herbs and foraged goods to salves and potions. Copper and gemstones to jewelry. Free animal processing supplies hides and meat. Enchanting is practice only. |
| Into the Wilds | Meadows and Hunting Grounds offer tracking and wildlife activities. Rabbit and deer skinning supplies hides and preserves meat for butchering. Pheasants go directly to the Tavern. Leather goods and food use the existing recipes. |

All stacks change together at completion. No material is reserved while work is underway. Time and recoverable resources accrue continuously. Selecting another preview preserves current work. Starting a different activity discards partial work. Recovery, sleep and reload preserve it. No consumption, equipment, commerce, persistent animals, actual spellcasting or combat exists. Identify stores a bounded score per examined type. No general knowledge records exist.

## Development rules

Ten general skill slots are available. A discovery offer pauses progression. Declining halves the next threshold. Automatic rediscovery normally stops after a second decline and can be toggled. Ordinary practice can start without owning the skill. Availability, physical feasibility and individual learning requirements are separate.

| Discovery points | Skills |
|---:|---|
| 100 | Basic Swordsmanship, Basic Unarmed Fighting, Running |
| 150 | 42 other skills, including all three new skills |
| 200 | Meditation, Balance |
| 300 | Footwork, Breathing |
| 400 | Observation |
| 450 | Exercise |
| 600 | Concentration |
| 900 | Mana Sense |

For a completed cycle let M be authored minutes before speed adjustments, E be fatigue effectiveness, T be the contextual training fraction, A be attribute training, and F be prior familiar minutes for this skill and activity.

- Discovery = rate × M × E, subject to eligibility. Familiarity does not reduce discovery.
- XP = base rate × M × E × (1 + T) × max(floor, 1 ÷ (1 + F ÷ 300)). Familiarity increases by M on eligible owned skills below mastery, including at a barrier. The floor is 20% for 139 configurations and 0.1% for Gather Branches and Rest. Rest has no skill XP. The 20% floor is reached at 1,200 prior minutes.
- Most Diversity primaries give 10 discovery and 10 base XP per nominal minute. Typical secondaries give 4 and 3. Specialist drills can give 12 XP, the combined drill gives 7 per qualified primary and the full course gives 3 per contributing skill. Wildlife secondaries range from 2/1 through 4/3. Failed gathering, hunts and traps still progress. The [activity table](content-reference.md#activities) is authoritative for exceptions.
- Natural effort = attribute rate × M × E × (1 + T + A). The twelve attributes start at 10 with two free points. Each natural increase spends 200, 2,400 then 9,000 effort respectively, up to three per attribute at Red. Innate, natural, racial allocation and class sources remain separate.
- A level costs ceil(50 × level^1.1) XP. Levels 50 and 75 stop XP accumulation until a path qualifies and the player chooses a refinement. Dedication accumulates M × E × (1 + T) without familiarity decay. Common gates require 600 and 1,800 effective minutes respectively.
- Basic Swordsmanship additionally accepts Footwork 25/50 or both Strength and Reaction. Each attribute independently needs 2/3 natural gains or a permanent value of 20/30 at the respective gates. No other skill currently authors alternate insights.
- Common effectiveness = 0.1 × level. Forty-five skills protect 40%. Footwork protects 60%. Basic Swordsmanship, Basic Unarmed Fighting, Running, Observation, Meditation, Concentration and Mana Sense protect 50%. Remaining budget weights are 100% original, then 50/50 original and first choice, then 20/40/40 original and both choices. Balanced retains the original mix. Choices can repeat. Mastery at 100 records historical achievement. No exceptional refinement is playable.
- Active handlers cover speed, Stamina/Mana/Focus efficiency, training, attribute effort, recovery, gathering success and examination capability/depth. Only authored contexts apply. See [mechanical effects](content-reference.md#mechanical-effects) for active and inactive bindings. Yield, quality, material savings, functional enchantment, combat and trap-resource effects remain inactive. The wildlife cap and exact point conversions are in the [release overview](../README.md#into-the-wilds).

## Resources and time

Health 110, Stamina 100, Mana 80 and Focus 100 are fixed maxima. Focus the attribute is separate. A cycle requires its adjusted gross cost up front. Duration and resource costs divide base values by one plus their respective modifiers. Stamina also multiplies by one minus Well Rested. The engine prorates cost and recovery over elapsed time, then clamps each pool. Hunting and trapping do not spend ammunition, bait or Mana.

| Per world minute | Ordinary | Dedicated | Sleeping |
|---|---|---|---|
| Stamina points | 0.1 strenuous, 0.5 light, 1 idle | 2.5 resting before applicable modifiers | 4 |
| Mana % of maximum | 0.25 | 1 during Mana Recovery | 0.375 |
| Focus % of maximum | 0.15 | 1.5 during Meditation before bonuses | 0.75 |

Dedicated and sleep rates replace passive rates. Automatic recovery keeps one suspended session, checks Stamina then Mana then Focus, and checks thresholds at cycle boundaries. Thresholds default to 100%. Disabling automation stops unaffordable repeats. Missing materials stop production.

At Red and baseline Endurance, fatigue per world hour is +2.25 strenuous, +1 light, +0.5 idle, −0.5 resting, −0.15 meditating and −4.5 sleeping. Above 10 Endurance, positive rates divide by 1 + 0.005 × excess Endurance and sleep clears fatigue faster by that factor. Rest and meditation keep their base fatigue rates. Effectiveness interpolates from 100% through fatigue 16 to 90% at 18, 50% at 24 and 10% at 36. Rest uses full effectiveness and meditation averages ordinary effectiveness with 100%.

Full Red sleep lasts eight world hours. Baseline allowance is ten hours per rolling day, adjusted for biology with an eight-hour minimum. Automatic sleep can wait for full allowance or clear fatigue. Clearing fatigue after at least half a full sleep grants Well Rested, up to 20% lower Stamina costs for twelve hours scaled by sleep fraction. The bonus tapers after the first quarter.

Normal simulation advances ten world seconds per real second. Extra acceleration spends banked real seconds at speed minus one. Offline absence banks up to 24 hours without granting production or recovery. Sleep uses free 96× acceleration over normal. Timed travel is a single free world-clock step with light fatigue and recovery, including during manual pause. Work stays frozen during travel.

| Origin | Destination and minutes each way |
|---|---|
| Gwendon | Tavern 2, Tailor’s Workshop 3, Jeweler’s Workshop 3, Tannery 4, Farmlands 5 |
| Woodland Trails | Woodland Meadows 5, Hunting Grounds 12 |

Other directory links are immediate. There are no travel encounters.

## Measurements and persistence

The generated production bundle is 254,324 bytes on disk in the Windows workspace. Schema 2 retains the existing local slot, IDs, cycle snapshots, selections, ledger, familiarity, history, examination scores and interruption state. The System Log is capped at 50. Journal entries are presentation records. Test one tab at a time. There are no cloud saves.

Synthetic benchmark medians over three builds and three headless browser pages per size. Windows x64, i9-12900KF, 16 GiB, Node 22.14.0, Chrome 159. Times in milliseconds. Heap figures are retained browser heap estimates. Simulation covers 600 clock updates. See [benchmark](../tests/scale-benchmark.mjs) and [workload construction](../tests/scale-workloads.mjs).

| Skills / activities / places | Bundle bytes | Build | Init | Retained MiB | 10k lookup batch | 1× / 100× simulation | Save after activity sampling |
|---|---:|---:|---:|---:|---:|---:|---:|
| 100 / 250 / 25 | 393149 | 70.1 | 13.9 | 1.17 | 1.27 | 0.4 / 4.6 | 13899 bytes |
| 500 / 1500 / 150 | 2438151 | 291.6 | 56.4 | 4.80 | 1.76 | 0.6 / 5.2 | 108231 bytes |
| 1000 / 5000 / 500 | 9297152 | 888.9 | 165.9 | 15.44 | 2.31 | 0.4 / 4.6 | 371504 bytes |

Browsing left the ten-skill fixture at 5,378 bytes across all sizes. Sampling one second of statistics and discovery per activity increased it as shown. Small uses a reduced in-memory catalog to retain the original 25-place and 1,000-link workload. It excludes four empty destinations, duplicate meadow offerings and some secondary links. These desktop workloads leave physical mobile latency unmeasured. Monitor inventory rendering, save growth, real mobile performance and cache behavior.

## Decisions for design review

1. **Recovery versus exertion.** Both traps passively recover their full gross Stamina and Focus costs at base speed. Starting still requires sufficient resources. Their long cycles produce more fatigue per attempt than a short hunt despite lower hourly exertion. Test whether time alone is enough of a tradeoff.
2. **Production versus experience.** At base rates deer yield an expected four meat and two hides per hunting hour before processing. Rabbits yield 3.9 of each. Pheasants skip skinning but yield only 1.8 meat per hunting hour. Free facility work produces six hides or eighteen meat per hour. Wildlife favors skill development over throughput. Measure the value of the alternate path before changing yields.
3. **Shared progression.** Tracking earns 10 base XP per dedicated minute versus 1–3 indirectly. A 45-minute trap can cross its primary discovery threshold in a single cycle and develops multiple secondaries. Watch early offers against the ten-slot limit and familiarity incentives to switch configurations.
4. **Travel and recovery.** Repeated travel can restore resources without spending real time or Time Bank. Recovery checks run at cycle boundaries, so a pool restored by travel or sleep can still wait for the next recovery cycle. Review before expanding timed routes.
5. **Future scope.** No multi-activity trapping, combat, live animals, species-specific leather, equipment use, consumption, forgetting, mergers, evolution, independent Synergy XP or class advancement. Review these observations before authorizing any rebalance or Resonance work.
