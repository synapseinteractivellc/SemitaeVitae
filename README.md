# Semitae Vitae: Paths Unwritten

> Current pre-alpha release · **v0.0.6.2.7 — Quality of Life** (December 21, 2026). Diversity's initial content expansion is complete; balance remains provisional. Resonance is the next design milestone.

**You are not defined by the System. The System reflects what you have become.**

[Play the game](https://synapseinteractivellc.github.io/SemitaeVitae/) · [Principles of Ascension](docs/principles-of-ascension.html) · [Changelog](CHANGELOG.md)

Developer references: [Content authoring guide](docs/content-authoring.md) · [Generated content reference](docs/content-reference.md) · [Foundations acceptance report](docs/foundations-completion.md) · [Persistence architecture](docs/foundations-persistence.md) · [Indexing and performance](docs/foundations-indexes.md)

## Current release — Quality of Life

Browse Gwendon through In Town, Outskirts of Town, Northern Mines, Farmlands and Woodlands. Breadcrumbs and Active Action links browse without travelling. Currently, Visit commits travel on timed routes. The waiting link opens interrupted work during recovery or sleep. Separating browsing from actual travel is a deferred design correction (see playtest findings below).

Wide screens show four columns with sticky side panels. Expand Quick Inventory on smaller screens to see the last ten distinct acquisitions. Counts come from Inventory and can reach zero. Gold remains locked. Drag a skill by its handle or use Move Up and Move Down. The declined bank starts collapsed.

Schema 2 saves retain their existing skill order and begin with no inferred acquisitions. Display order never changes progression. The [skill catalog](docs/design/skill-catalog.md), [design principles](docs/design/design-principles.md), [worldbuilding](docs/design/worldbuilding.md) and [backlog](docs/design/backlog.md) describe design intent and future work. The [content reference](docs/content-reference.md) describes implemented definitions.

Quality of Life release commit: [`40591bc`](https://github.com/synapseinteractivellc/SemitaeVitae/commit/40591bcf24dd268b15164036bd205efab5c30c4e). [Deployment #38](https://github.com/synapseinteractivellc/SemitaeVitae/actions/runs/50754609666) completed successfully with 196/196 automated tests passing.

### Into the Wilds

Follow animal trails, hunt small game or set a trap beyond Woodland Trails. Take your catch to the Tannery and Tavern to turn hides and meat into goods. This release concludes Diversity’s major content expansion. See the [Diversity review](docs/diversity-review.md).

Work the village fields, process hides and meat, or follow a gemstone from the Iron Mine to a finished ring. Nine new skills complete the eight primary Crafting and nine primary Gathering skills.

Read at the Library, experiment with mana at the Mage’s Workshop or meditate in the Temple. Examine your possessions through Inventory to discover Identify.

Visit the Training Yard for martial and physical training, swim at the Riverbank or practise silent movement on the Woodland Trails. Fell trees at the Logging Grounds, carve handles at the Carpenter’s Workshop and take them to the Blacksmith. The Herbalist now prepares medicinal herbs. Facilities and tools are free. All finished items are yours.

The Foundations architecture preserves Growth's playable content while moving definitions into validated JSON, shared registries, derived indexes and an explicit publication manifest. It separates permanent accomplishments from current skill ownership and presentation history, and restores interrupted activities, recovery and sleep.

- Ten general skill slots, 53 discoverable Common skills and 141 repeatable activity configurations.
- 26 accessible destinations beyond Gwendon’s directory, including four Training Yard areas and two wilderness sites. Inventory tracks 62 item types.
- Character creation, local persistence, contextual skill discovery, acceptance, declining and configurable rediscovery.
- Skill levels 1–100, XP, familiarity, diminishing returns, breakthroughs at 50 and 75, hybrid refinements and permanent mastery records.
- Twelve attributes, natural development, free-point allocation and contextual skill benefits.
- Health, Stamina, Mana, Focus, biological fatigue, automatic recovery, sleep and Well Rested benefits.
- World Clock, Time Bank, variable acceleration, System Log, Journal and developer diagnostics.
- Content templates, validation, isolated previews, deterministic compilation and publication safeguards.

Foundations baseline commit · [`84d4ed9`](https://github.com/synapseinteractivellc/SemitaeVitae/commit/84d4ed98c30a208aafc9355307ae1ca29948558d). [Deployment \#29](https://github.com/synapseinteractivellc/SemitaeVitae/actions/runs/50596264033) succeeded. Final acceptance reported 146/146 automated tests, five browser suites and 14,600 matching skill-effect comparisons against Growth. Physical mobile performance and existing-browser cache behavior remain verification items.

**The Village Artisan saves carry forward.** Existing recipe IDs, quantities, examination progress and active orders are preserved. Pre-Mind schema 2 saves start with full Focus, empty examination records and Mana and Focus targets of 100%. Continue in the same browser and origin. The schema 2 slot, Training Yard ID, prior offerings, familiarity, skill records and possessions remain intact. Older saves begin with no saved training preferences.

**Upgrading from The Working Village.** Existing items and skills are preserved. An unfinished pre-update dagger or sword without a handle stops with a System Log notice. No materials are spent. Carve a handle and restart the order.

**Upgrading directly from Foundations.** Reload in the same browser and origin. The first load adds an empty inventory and converts Conditioning to Exercise and Gathering to Scavenge. Slots, levels, experience, gate credit, mastery, discovery and decline records carry over. Replaced specialization choices become Balanced. A branch cycle keeps its fraction complete at the new duration and cost. Unarmed Combat keeps its ID as Basic Unarmed Fighting. Earlier Growth saves stay separate. The schema 2 slot remains `semitae-vitae.foundations.v2`. Use one tab at a time. Stale-write protection does not synchronize tabs.

### Current playable skills and locations

Basic Swordsmanship, Basic Unarmed Fighting, Footwork, Running, Exercise, Scavenge, Observation, Meditation, Concentration, Mana Sense, Mining, Smithing, Lifting, Breathing, Balance, Woodcutting, Woodworking, Herbalism, Foraging, Fishing, Navigation, Basic Spearmanship, Basic Axemanship, Basic Dagger Wielding, Basic Archery, Basic Shield Handling, Basic Staves, Basic Throwing, Flexibility, Sprinting, Climbing, Swimming, Jumping, Stealth, Visualization, Listening, Mana Control, Mana Infusion, Ritualism, Soul Awareness, Identify, Leatherworking, Tailoring, Cooking, Alchemy, Enchanting, Jewelcrafting, Farming, Skinning, Butchering, Tracking, Hunting and Trapping.

The Village Square and General Store are also accessible. The Outskirts and Deep Woodlands remain locked. Exploring the trails trains Navigation without relocating the character or revealing new sites. You cannot forget skills or equip weapons.

Gather branches in the Woodlands, mine ore, break stone or carry materials at the Iron Mine, or meditate and rest at home.

The Blacksmith uses two ore per ingot. One ingot makes ten nails. A dagger takes one ingot and a sword takes three. Each blade also requires one Tool Handle, carved from a single Branch. Each cycle consumes its ingredients and awards the full output together at completion. A shortage stops repetition. Stopping early discards partial work and keeps ingredients. Recovery, sleep and saved sessions preserve interrupted work. Only one activity runs at a time.

### Into the Wilds

From Woodland Trails, visit **Woodland Meadows** (5 world minutes each way) for rabbits and pheasants or **Hunting Grounds** (12 minutes) for both plus deer. Deep Woodlands is visible and unavailable. The Horned Rabbit has a [wildlife definition](content/wildlife.json) but no available methods or encounters. Routes follow the free travel rules below.

Search for Animal Tracks, Examine Animal Tracks and Follow Animal Trails take 5, 3 and 15 world minutes respectively. Their Stamina/Focus costs are 2/2, 0/3 and 5/3. No prior trail, item or skill is required. Completed exercises provide brief observations. No knowledge record is created.

| Target | World minutes | Stamina / Focus | Base chance | Expected carcasses per hour |
|---|---:|---:|---:|---:|
| Hunt Wild Rabbit | 10 | 5 / 2 | 65% | 3.9 |
| Hunt Pheasant | 15 | 6 / 3 | 45% | 1.8 |
| Hunt Deer | 30 | 12 / 5 | 25% | 0.5 |
| Trap Wild Rabbit | 30 | 3 / 2 | 60% | 1.2 |
| Trap Pheasant | 45 | 4 / 3 | 40% | 0.53 |

Expected rates assume continuous base-speed cycles. All new work costs zero Mana. Hunting uses strenuous exertion. Trapping uses light exertion and occupies the whole cycle, including waiting. Implements, traps and bait are provided. The chance shown is fixed at cycle start. Each completed attempt rolls once. Failure pays the same costs and grants the same progression as success. Success adds one whole carcass. No weapon XP is granted.

**Chance calculation.** Each allocated effectiveness point contributes the following percentage points. Sum only the effects applicable to that activity, cap the wildlife bonus at 20 percentage points, add it to the target’s base chance and clamp to 0–100%. One Common level supplies 0.1 points across the entire skill. The three new skills protect 40% and refine 60%.

| Context | 2 per point | 1 per point | 0.5 per point |
|---|---|---|---|
| Hunting | Hunting encounter detection | Hunting approach concealment, Tracking detection and interpretation | Observation visual signs, Listening auditory detection, Stealth visual and auditory concealment |
| Trapping | Trapping capture success | Trapping concealment and Tracking detection | Observation visual signs |

Tracking speeds track exercises. Hunting improves hunting speed and Stamina efficiency. Trapping improves whole-cycle speed because preparation and waiting share one timer. Its material efficiency is inactive. Navigation conserves Stamina while following trails and hunting deer. Breathing also applies to deer pursuit. Concentration reduces Focus use while examining tracks and trapping. These are direct contextual effects. No separate Synergy progression exists.

**Progression.** Each new skill requires 150 discovery points. Dedicated primary rates are 10 discovery or 10 base XP per nominal minute. Secondary rates range from 2/1 to 4/3. For example, rabbit hunting contributes 4/3 to Tracking, 3/2 each to Observation and Stealth, and 2/1 to Listening. See [all authored rates and attribute effort](docs/content-reference.md#activities).

**Processing.** Choose a carcass source at the Tannery or Tavern. Skin one rabbit for one Raw Hide and one Skinned Wild Rabbit Carcass, or one deer for four Raw Hide and one Skinned Deer Carcass. Both outputs arrive together. Butcher a skinned rabbit or whole pheasant for one Raw Meat, or a skinned deer for eight. Process hides into leather and meat into meals using the existing recipes. The free facility options remain available and leave owned carcasses untouched.

Combat, live capture, persistent traps, creature simulation, ownership of live animals and encounters remain deferred. The seven unimplemented foundational skills are Concealment, Persuasion, Bartering, Deception, Intimidation, Etiquette and Leadership.

### The Village Artisan

| From Gwendon | World minutes each way | Work available |
|---|---:|---|
| Farmlands | 5 | Harvest wheat, vegetables and plant fiber, tend fields and mill wheat |
| Tannery | 4 | Skin animals, tan hides and make leather gloves, boots and armor |
| Tailor’s Workshop | 3 | Spin thread, weave cloth and sew shirts, trousers and padded armor |
| Tavern | 2 | Butcher animals, bake bread, cook fish, roast meat, make stews and preserve berries |
| Jeweler’s Workshop | 3 | Polish gemstones and make copper or gemstone rings and pendants |

Trips on these five routes and the two wilderness routes resolve in one step. They advance world time even when the simulation is paused. Walking incurs light fatigue and ordinary light recovery without charging the Time Bank or advancing the interrupted job. Use Return to Gwendon to travel back. Checking Inventory or reloading charges no trip. Other sites retain immediate navigation.

**First order.** Harvest five Wheat and mill them into three Flour. Take the flour to the Tavern, choose Bread and press Begin. Two Flour yield one Bread. Production stops with one Flour left. For a longer chain, harvest Plant Fiber, spin Thread, weave Cloth and sew a shirt.

**Recipe controls.** The product selector remembers the preview separately from the running order. Press Begin to switch. Smithing, smelting and woodworking use the same controls with their original recipe IDs. Maximum cycles equal the smallest whole ratio of owned to required quantities across ingredients. Multiply by output per cycle for maximum units. This excludes recoverable resource limits. No ingredients are reserved. Inputs and output change together on completion. Missing ingredients stop repetition. Pauses, recovery, sleep and reload preserve unfinished work.

**Other facilities.** Gather copper and search for rough gemstones at the Iron Mine. The Blacksmith smelts two Copper Ore into one Copper Ingot. Gemstone searches roll once on completion at 25%. Failure gives normal progression without an item. Mining improves speed and Stamina efficiency. Detection bonuses remain inactive. The Herbalist makes a healing salve and three potions from Prepared Herbs and foraged materials. The Mage’s Workshop supplies all samples for Rune Inscription, Magical Binding and Gemstone Enchantment.

**Balance.** All nine new Common skills use the 40% inherent and 60% refinable split, Balanced and ordinary refinements. Discovery requires 150 points. Per nominal world minute a primary contributes 10 discovery or 10 base XP, a secondary 4 or 3. Existing fatigue, familiarity (20% floor), breakthroughs and mastery apply. Each specialized profile assigns half its refinable weight to the named effect and splits the remainder in the original proportions.

Duration and each resource cost divide their base by one plus the sum of relevant allocated points divided by 100. Each new skill improves the speed of its own work. Leatherworking, Skinning and Butchering can also reduce Stamina costs. Breathing, Concentration and Mana Control apply only in linked contexts. Enchanting uses light exertion. Other new work uses the existing strenuous production rates. Enchanting costs 5/3, 15/5 or 20/5 Mana/Focus. Alchemy and jewelry cost Focus and Stamina only. See [recipes](docs/content-reference.md#production), [resource costs and rates](docs/content-reference.md#activities), [effects](docs/content-reference.md#skill-effects-and-contexts) and [item properties](docs/content-reference.md#items).

The village supplies unlimited fields, carcasses and minor components. All 33 new items are Common stacks with an authored category and two examinable facts. Finished products are possessions only. Consumption, equipment, crop simulation, functional enchantments, quality, stability rolls, yield and material savings remain deferred. Anatomical Insight is a future Butchering refinement with no current qualification or bonus.

### Mind and Mana playtest values

- **Library** offers History, Natural World, Magical Theory, Anatomy, Crafting Theory and The System. Read for 10 world minutes and 3 Focus, Study for 20 and 8, or Visualize for 15 and 6. These train mental skills only. Mental Rehearsal takes 10 minutes and 4 Focus.
- **Mage's Workshop** offers ambient and internal sensing, manipulation, sustained flow, contact infusion and Mana Recovery. Stone, iron and wood are supplied. Infusion never spends or produces inventory.
- **Temple** offers Meditation, Introspection, Contemplate the Soul, Examine Spiritual Phenomena, Practice Ritual Forms and Prepare Ritual Space. **Woodland Trails** adds Listen to Surroundings and Localize Sounds.
- **Inventory** lets you examine an owned item repeatedly for 2 world minutes and 2 Focus per base cycle. The first completion reveals one property. Identify shortens later cycles and adds its allocated capability and depth points to the item type's score each completion. The score starts at one and caps at two. Each whole point reveals one authored property. Rarity appears on items with authored metadata. Condition and magical characteristics remain undefined. Nothing is spent from the stack.

All new exercises are open before skill discovery. Seven new Common skills each require 150 discovery points. Per nominal world minute, primary contributions give 10 discovery or 10 base XP and secondary contributions give 4 discovery or 3 base XP. Existing fatigue, training bonuses, familiarity (20% floor), gates and mastery apply. Mana Recovery gives neither skill nor attribute progress. See the [activity table](docs/content-reference.md#activities) for every cost and contribution and [skill effects](docs/content-reference.md#skill-effects-and-contexts) for contexts.

Each Common level supplies 0.1 effectiveness points. The seven new skills protect 40% and distribute the other 60% through Balanced or ordinary refinements. Each specialized profile puts half its refinable weight on its focus and distributes the rest according to the original weights. Unsupported effects remain inactive. Meditation remains Mental. Spiritual is a tag.

| Resource | Fixed maximum | Passive per world minute | Dedicated | Sleep |
|---|---:|---:|---:|---:|
| Mana | 80 | 0.25% | 1% during Mana Recovery | 0.375% |
| Focus | 100 | 0.15% | 1.5% during Meditation before recovery bonuses | 0.75% |

Rates use maximum capacity and replace one another. Meditation and Breathing recovery effects multiply the meditative Focus rate by one plus their combined recovery fraction. Mana stays passive during Meditation. Focus (FOC) remains an attribute independent of the resource and fatigue. Offline time adds only Time Bank credit.

An activity requires its full adjusted cost to begin. Duration and costs each divide their base by one plus the applicable speed or efficiency fraction. Each allocated point at rate 1 contributes 0.01 to that fraction. Mana Control reduces relevant Mana costs. Concentration, Breathing and Visualization reduce Focus costs only in their authored contexts. During each time step, subtract the adjusted cost times the fraction of the cycle elapsed and add recovery for the elapsed world minutes. Clamp to zero and maximum. Internal values retain fractions.

When repetition becomes unaffordable, one suspended session retains the configuration and examination target. Automatic recovery checks Stamina, Mana and Focus in that order after each recovery cycle. Each depleted pool must meet its own target and cover the next cost. Otherwise the activity stops when automation is off. Sleep preserves interrupted work and discovery prompts can pause recovery.

These exercises do not cast spells, execute rituals, grant soul powers, teach practical techniques or create persistent infused materials. There is no general Knowledge system or book collection.

### Training in Gwendon

- **Martial Yard** offers Weapon Practice and Practice Footwork. Choose Sword, Unarmed, Spear, Axe, Dagger, Shield or Staff for fundamentals. Choose Sword and Shield for the Combined Weapon Drill.
- **Archery Range** offers Ranged Practice with Bow and Throwing Weapons.
- **Exercise Yard** provides Run Laps, Lift Weights, Physical Exercise, Stretching, Sprint Drills and Controlled Breathing.
- **Obstacle Course** offers the training wall, jumps, balance practice and a full course.
- **Riverbank** adds Swim Laps and **Woodland Trails** adds Practice Silent Movement.

An existing activity can continue while browsing. Each practice tile remembers the last valid subject and focus in the character save. Changing either previews a configuration. Press Begin to switch practice. A running or suspended session retains its original offering through recovery, sleep and reload. No player materials or equipment are required for drills.

Anyone can attempt a specialized drill. At level 10 the relevant skill starts learning from it. Defensive Forms uses Basic Swordsmanship, Thrusting Drills uses Basic Spearmanship, Precision Shooting uses Basic Archery and Rapid Strikes uses Basic Unarmed Fighting. The Combined Weapon Drill checks Basic Swordsmanship and Basic Shield Handling separately. Each unmet rule suppresses only that skill’s discovery, XP, familiarity and dedication. Other skills, attributes and activity counts continue to develop. A single start notice explains unmet rules. The game rechecks learning on each completion.

The Blacksmith now forges iron spears, axes and throwing knives. The Carpenter’s Workshop makes wooden bows, shields, arrows and shafts. A spear needs a wooden shaft, an axe needs a tool handle and a shield needs an ingot. Crafted gear remains inventory only. See the [recipes](docs/content-reference.md#production) and [training configurations](docs/content-reference.md#practice-selections).

### Body and Blade playtest values

| Training | Discovery per world minute | Base XP per world minute |
|---|---:|---:|
| New fundamentals, dedicated physical training and crafting, primary | 10 | 10 |
| Secondary contributions | 4 | 3 |
| Single specialized primary, once qualified | 10 | 12 |
| Combined drill, per qualified primary | 10 | 7 |
| Full obstacle course, per skill | 3 | 3 |

Existing activities retain their authored rates. All thirteen additions need 150 discovery points. Each new activity uses the existing 20% familiarity floor. Stretching, Controlled Breathing, Practice Balance and silent movement use light exertion. Other additions use strenuous exertion. Exercise intensity and passive recovery can make slow drills sustainable. Watch how quickly Controlled Breathing develops compared with indirect practice.

The full course distributes 18 base XP per minute across six skills if all are owned. Each receives 30 per ten-minute cycle, compared with 100 over ten minutes of dedicated training before modifiers. Specialized practice provides a separate familiarity pool and higher single-skill XP. Fundamentals have no new cap. Monitor the value of switching drills to avoid familiarity decay and how soon a character fills ten slots.

Footwork is now Physical with Martial secondary, preserving its ID and benefits. The catalog has nine primarily Martial and twelve primarily Physical skills. New skills protect 40% of effectiveness and refine 60%. Balanced keeps the original allocation. Ordinary focuses place half their profile on the focus and distribute the other half proportionally. Shield Bash and Submersion use their own authored profiles. Only supported training speed, efficiency and recovery benefits apply. Attack speed and related combat effects remain inactive. Combat, equipment, injuries, drowning, detection and exceptional refinements are deferred.

### Woodland gathering

Gathering never depletes a site. A completed attempt always spends the usual time and stamina and awards ordinary progression, even when it yields nothing. Skill offers and stamina recovery can pause repetition. The activity and active action panels show the current chance, last result and lifetime successful attempts. Food and herbs are possessions only. Cooking, consumption, healing, alchemy, bait, quality and variable yields are deferred.

| Activity | Base | Balanced level 100 | Successful output |
|---|---:|---:|---|
| Gather Medicinal Herbs | 65% | 80% | 1 Medicinal Herb |
| Gather Wild Berries | 85% | 100% | 3 Wild Berries |
| Gather Mushrooms | 70% | 87.5% | 1 Mushroom |
| Gather Edible Roots | 80% | 97.5% | 2 Edible Roots |
| Fish the River | 50% | 70% | 1 Freshwater Fish |

The game sets the chance at cycle start and saves it with unfinished work. It draws once at completion when chance is below 100%. Final chance in percent equals the base plus five percentage points for each allocated point of Herbalism herb detection, Foraging food detection or Fishing success on its own activities, clamped to 0–100%. Common budget is 0.1 × level. At level 50 Balanced Fishing allocates 5 × 0.40 = 2 points to success, raising the chance to 60%. Observation and attributes develop independently and add no probability bonus. All other production is guaranteed.

### Diversity playtest values

The twelve woodland activities use the same 10/10 primary and 4/3 secondary discovery/XP rates per nominal world minute. The six woodland skills each require 150 discovery points. Attribute effort follows the ordered activity table at 1, 0.7, 0.4 and 0.3 per minute where present. All twelve use strenuous exertion, the 20% familiarity floor and ordinary fatigue rules. Breathing applies efficiency and active recovery to felling and sawing. Lifting applies efficiency to felling. Scavenge applies speed and efficiency to deadwood. Herbalism speed applies to both gathering and preparation.

All six skills protect 40% and refine 60% proportionally. Each ordinary focus splits its own distribution equally between the original mix and the named effect. Existing gate weights then apply at levels 50 and 75. Balanced keeps the original mix. In Woodworking, Efficiency emphasizes future material savings and Endurance emphasizes stamina efficiency. Inactive effects remain visible on skill cards. Navigation currently reduces Stamina costs only for Follow Animal Trails and Hunt Deer.

The ten activities added or revised in The Working Village give their primary skill 10 discovery points and 10 base XP per world minute. Secondary skills receive 4 discovery and 3 base XP per minute. These secondary values also apply to Balance and Breathing on existing activities. Existing modifiers still apply. Thresholds are 150 for Mining, Smithing, Lifting and Scavenge, 200 for Balance, 300 for Breathing and 450 for Exercise. See the [activity tables](docs/content-reference.md#activities) for per-activity relationships and effort.

The seven Working Village skills start with 40% inherent and 60% refinable effectiveness, both distributed proportionally. Balanced is their only current choice. Existing retained skills keep their individual allocations. Exercise boosts natural attribute effort on Lift Weights and Physical Exercise without increasing skill XP. Breathing supports stamina efficiency during related exertion and active recovery on its linked activities. Balance can progress but has no active effects yet. Inactive effects spend their allocation without providing a substitute bonus. CON means Control in the current registry. Attribute influence metadata does not modify growth.

## Vision and design principles

Semitae Vitae is a progression-focused role-playing game incorporating idle and incremental mechanics to respect the player's time without sacrificing meaningful participation. Actions reveal skills, skills shape identity, and progression opens a wider world. Preparation, advancement and discovery are equally legitimate approaches, not formal selectable paths.

**Automate the repetition. Preserve the adventure.**

- Players determine direction, priorities and consequential decisions. Automation may execute repetition without automating meaningful choices.
- Time acceleration reduces waiting, not the importance of decisions. Absence generates opportunity, not accomplishment.
- Continued advancement requires increasingly meaningful challenges, experiences, materials and opportunities. Noncombat progress matters as much as combat progress.
- Skills represent proficiency; techniques represent how that proficiency is applied. Skills are not arbitrary permission slips for ordinary actions.
- Capabilities arise from the interaction of skills, attributes, knowledge, experiences and accomplishments. Tags alone grant no mechanical benefits.
- Information may be obtained through identification, knowledge, observation, experimentation, instruction or experience. No single method invalidates the others.

**Skill level determines proficiency. Refinement determines expression. Mastery determines opportunity.**

Inspirations include Melvor Idle, Theory of Magic, World of Warcraft, Scapewatch: Idle MMO, Archmage Idle, Elydes, Carve the Lay and The Legend of Randidly Ghosthound.

## Diversity — completion and deferred review

Diversity expands meaningful character choices through playable content. The approved design catalog contains 60 Common skills across 11 primary classifications. The initial release exceeded its planning targets of approximately 30–40 discoverable skills and 15–20 accessible locations: 53 skills, 141 activity configurations, 149 offerings, 26 accessible destinations and 62 item types are implemented. The six Social skills and Concealment are deliberately deferred until their supporting systems justify them. The initial content expansion and Quality of Life update are complete; further balance and supporting systems remain future work.

| Primary classification | Common skills |
|------------------------|--------------:|
| Martial                |             9 |
| Physical               |            12 |
| Mental                 |             3 |
| Perceptual             |             3 |
| Survival               |             3 |
| Gathering              |             9 |
| Magical                |             4 |
| Crafting               |             8 |
| Social                 |             6 |
| Soul                   |             1 |
| System                 |             2 |
| **Total**              |        **60** |

The [foundational skill catalog](docs/design/skill-catalog.md) records design intent; the [generated content reference](docs/content-reference.md) records implemented definitions. Spiritual is a descriptive tag. Soul, Social and System are registered classifications.

### Deferred gameplay and balance

- Further expand Gwendon, contextual activities, discovery and skill-specific breakthroughs and refinements when supporting mechanics justify them.
- Continue the 40% inherent and 60% refinable default for new skills, allowing explicit exceptions.
- Extend production to other crafts. Smelting already contributes to Smithing.
- Defer item quality, durability, equipment bonuses and sophisticated inventory management. Further recipes, yields, costs and currency/transaction rules remain to be designed.
- Review timed travel before expanding routes. Separate location browsing from committed travel; encounters remain deferred.
- Review discovery rates, XP, repetition decay, natural development and breakthrough availability through playtesting.
- Skill forgetting is deferred. Future skill loss should not erase actual activity history or acquired items; precise historical qualification behavior remains open.

### Pinned playtest findings — December 31, 2026

- **Trapping and fatigue:** A character repeating Trap Wild Rabbit throughout Day 1 reached Day 2 at 00:01 with fatigue 16.01/36 and was still only Weary (95% effectiveness) around 01:00. Earlier playtesting found that passive Stamina and Focus recovery can offset the trap's gross costs. Review activity duration, exertion, passive recovery, fatigue accumulation and sleep incentives together during the later balance pass. No immediate numerical changes are authorized.
- **Browsing versus travel:** The player reported that browsing Gwendon → Woodlands → Logging Grounds and clicking a button labeled `Visit - 12 world mins` advanced the World Clock before selecting an activity. This conflicts with the intended distinction between viewing a location and physically going there. Desired behavior: inspect locations and available tasks without time advancement or relocation; charge travel only when committing to work at the selected destination. Travel remains free of Time Bank charges, and intended passive recovery should reflect actual elapsed world time. Explicit travel without starting work, interruption behavior and final route handling remain open for design review. The reported route/label has not been independently reproduced. No travel implementation change is authorized now.

These findings are deferred, not release blockers. The current gameplay remains unchanged while the next progression systems are designed.

### Pre-alpha release approach

Prefer frequent, substantive playable updates to GitHub Pages over long local-only milestone cycles. Structural changes may still require multiple checkpoints. Publish tested content increments with clear changelog entries and use actual playtesting to refine balance and design. Preserve validated content, stable references, safe persistence and regression coverage. Intentional gameplay changes require corresponding test updates, not silent weakening of checks.

## Character creation and world

Every character begins at age 16, Human, Red level 1, Unclassed, with ten empty general skill slots. The System awakening occurs on the individual's sixteenth birthday. Character naming and validation are implemented; the detailed opening and tutorial remain planned.

### Gwendon — planned worldbuilding

Gwendon is a village of approximately 1,700 residents, supported by agriculture, timber, iron mining, hunting, herbalism and fishing. Mountains lie north and east; a mountain river runs near the eastern side, with woodland beyond it. Farms lie primarily south and west, with a trade road to the south. The player's inherited home lies toward the north near the mines; the mayor's house lies to the west, away from the river and forest.

The player grew up in Gwendon. Their father died in a mining accident; their mother, an administrative clerk who taught them literacy and arithmetic, later died and her body was recovered. The precise circumstances remain undecided. The village provided temporary wardship without a debt obligation. The player begins adulthood with a modest inherited home, no surviving immediate family and a mixed network of acquaintances and friends.

The wider kingdom has disputed neighbors to the north and south, maritime trade to the west and the Untamed Wilds to the east. Higher mana concentrations in the wilds support more powerful flora and fauna. A single Indigo monarch has ruled for roughly six centuries; six major noble houses have Blue leadership, with minor houses generally led by Green individuals. The mayor is high Orange and the village captain low Yellow. These are design facts, not implemented encounters or a finalized map. Exact kingdom names, NPC identities, travel routes and encounter distributions remain open.

| Proposed location | Opportunities                       |
|-------------------|-------------------------------------|
| Village Square    | NPCs, quests, introduction          |
| Training Yard     | Martial and physical practice       |
| Woodlands         | Gathering, woodcutting, exploration |
| Mine              | Mining and material extraction      |
| Blacksmith        | Smelting, smithing and repairs      |
| Library           | Study, magical theory and knowledge |
| Herbalist         | Herbs and remedies                  |
| General Store     | Future buying and selling           |
| Home or inn       | Rest, meditation, cooking           |
| Outskirts         | Future hunting and encounters       |

## Race, class and skill progression

### Planned racial and class progression

Race and class advance independently through continuous levels. Class evolution is planned at tier boundaries. The revised graduated progression model supersedes the older uniform 100-level tier proposal. Racial advancement is not implemented; exact balancing and class-specific application remain subject to review.

| Tier     | Planned general skill slots | Proposed level range |
|----------|----------------------------:|---------------------:|
| Red      |                          10 |                 1–24 |
| Orange   |                          12 |                25–74 |
| Yellow   |                          14 |               75–149 |
| Green    |                          16 |              150–249 |
| Blue     |                          18 |              250–399 |
| Indigo   |                          20 |              400–599 |
| Violet   |                          22 |              600–799 |
| White    |                          24 |              800–999 |
| Divinity |                         TBD |                 1000 |

### Skill progression

Skills have independent levels 1–100. Rarity: Common, Uncommon, Scarce, Rare, Epic, Legendary, Mythic, Pinnacle. Low/Mid/High/Peak rarity subdivisions from Rare upward are planned. Rarity and racial tier are distinct. Racial tier is the preferred primary rarity ceiling; Red's proposed maximum is Rare, with exact class ceilings unresolved.

Basic actions can be performed without skills. Discovery progress is separate from skill XP. Acceptance occupies a slot and starts at level 1. Currently, declining enables rediscovery at half the original threshold; after two declines rediscovery is suspended until manually enabled. The declined bank does not directly grant skills.

At levels 50 and 75, XP pauses until the player qualifies and selects a permanent refinement. Current Common dedication paths require 600 and 1,800 effective minutes; Basic Swordsmanship also has attribute and Footwork paths. Refinements redistribute the refinable share: 100% original before the first gate, 50/50 after the first, 20/40/40 after the second. A qualified option can be selected twice. Exceptional discovery, qualification and selection are independent; undiscovered options remain hidden. At level 100, mastery ends ordinary XP and records the achievement without independent additional power.

### Future synergy, integration and transcendence

Resonance is intended as a small, focused bridge toward complementary skill recognition and the qualification needs of later progression. Integration (authored skill mergers) and Transcendence (skill evolution and higher-rarity advancement) are the substantive upcoming gameplay milestones. Existing contextual effects already let skills complement one another. A separate Synergy XP system, independent bonuses or extensive skill-pair catalogs should only be introduced if a demonstrated design need justifies them. Exact Resonance mechanics remain open for design review; none of these three systems is implemented.

- Merger contributors must be at least level 10 and meet authored requirements. Same-rarity mergers inherit the lower of mean, median and 50, rounded down; vertical mergers begin at level 1.
- Evolution requires mastery at level 100 and additional authored qualifications. Vertical evolution begins at level 1; horizontal evolution may start at levels 1–50. Catalytic integration combines mastery with consumed contributors. Rarity-skipping advancement requires authored conditions and respects rarity ceilings.
- Mergers consolidate slots; evolution replaces a skill in its slot. Integrated capabilities should not require reacquiring consumed skills merely to perform their intended function.
- Historical mastery, refinements and ancestry can support qualifications without independently granting active bonuses. Preview benefits, losses and slot changes before acceptance. Exact recipes, synergy coefficients and inheritance rules remain subject to implementation design.

### Class acquisition and experience — planned

Initial class eligibility requires ten occupied skill slots. Offer approximately 5–7 eligible classes (potentially more) based on skills, rarity, mastery, ancestry, attributes and accomplishments. The player chooses a class and retains it even if skills later change. Early acquisition offers immediate benefits; delayed acquisition may yield better starting opportunities. Both paths should remain viable.

Skill level gains, successful crafts and combat can award race/class XP; failed crafts award less. Players choose the race/class split once classed. Exact formulas, pre-class allocation, tier breakthroughs, disparity consequences and class evolution compensation remain open.

## Attributes

| Physical         | Intended role             | Mental             | Intended role                      |
|------------------|---------------------------|--------------------|------------------------------------|
| Vitality (VIT)   | Health and recovery       | Resistance (RES)   | Magical/supernatural defense       |
| Endurance (END)  | Stamina and durability    | Willpower (WIL)    | Mental resilience and persistence  |
| Strength (STR)   | Physical force            | Intelligence (INT) | Reasoning, learning, magical power |
| Agility (AGI)    | Movement and action speed | Wisdom (WIS)       | Insight and mana efficiency        |
| Perception (PER) | Awareness and detection   | Control (CON)      | Precision and manipulation         |
| Reaction (REA)   | Reflexes and response     | Focus (FOC)        | Sustained concentration            |

Each starts at 10. Relevant activities grant up to three natural increases per attribute at Red; characters start with two free points. Permanent requirements count innate, natural, racial and class sources; natural requirements count only natural growth. Equipment and temporary modifiers are excluded from both. Current provisional maxima: 110 Health, 100 Stamina, 80 Mana and 100 Focus. Future tiers are intended to carry forward unused natural growth allowances. Racial and class attribute gains remain planned.

## System Assessment, time and persistence

The World Clock begins Day 1 at 08:00. Visible gameplay advances ten world seconds per real second, including idle time. Hidden or closed sessions accumulate real seconds in the Time Bank (24-hour cap), without advancing world time or simulating unattended progress. Acceleration is 1×/2×/5×/10×; only bonus time consumes the bank. Depletion or returning from a hidden tab restores 1× unless manually paused. Manual pause persists and freezes simulation; pending skill offers also freeze simulation. Age is stored but does not advance yet.

Fatigue reduces effectiveness. Automatic stamina recovery and sleep are configurable. Sleep advances world time without consuming the Time Bank; sufficient sleep grants Well Rested. The System Log retains 50 recent entries; the Journal preserves milestones. Manual saves, 30-second autosaves and milestone saves preserve progression. Reload restores viewed location, interrupted activities, recovery and sleep; temporary acceleration resets to normal.

Future System Assessment should evaluate meaningful growth, mastery, discoveries, accomplishments and challenges rather than impose a rigid age penalty. A productive Unclassed scholar should not be treated as stagnant merely for remaining Unclassed. Reward calculated risks, not reckless behavior or compulsory combat. Criteria, time windows, warnings, penalties and recovery remain open; no assessment penalties until sufficient content and testing exist. No forced retirement or permanent age-related death is planned for the initial game.

## Implementation roadmap

| Release  | Milestone                                                            | Status       |
|----------|----------------------------------------------------------------------|--------------|
| v0.0.1   | Genesis — landing page                                               | Released     |
| v0.0.2   | System Integration — character and village interface                 | Released     |
| v0.0.3   | First Steps — actions, history, time and persistence                 | Released     |
| v0.0.4   | Discovery — skill offers, slots and declined bank                    | Released     |
| v0.0.5   | Growth — progression, refinement, mastery and recovery               | Released     |
| v0.0.6.1 | Foundations — content architecture, history and authoring            | Released     |
| v0.0.6.2 | Diversity — skills, activities, resources and Gwendon | Initial scope complete; balance deferred |
| v0.0.6.2.1 | The Working Village — mining, smithing and inventory | Released |
| v0.0.6.2.2 | The Living Woodland — gathering, woodworking and fishing | Released |
| v0.0.6.2.3 | Body and Blade — selectable training and skill-specific learning | Released |
| v0.0.6.2.4 | Mind and Mana — study, mana practice and examination | Released |
| v0.0.6.2.5 | The Village Artisan — interconnected gathering and crafting | Released |
| v0.0.6.2.6 | Into the Wilds — tracking, hunting, trapping and carcass processing | Released |
| v0.0.6.2.7 | Quality of Life — navigation, inventory and skill ordering | Released |
| v0.0.6.3 | Resonance — focused complementary skill recognition and progression groundwork | Next design milestone |
| v0.0.6.4 | Integration — skill mergers                                          | Planned      |
| v0.0.6.5 | Transcendence — evolution and higher rarity                          | Planned      |
| v0.0.7   | Identity — racial and class progression                              | Planned      |
| v0.0.8   | Conflict — combat and encounters                                     | Planned      |
| v0.0.9   | Exploration — broader inventory, knowledge, NPC and crafting systems | Planned      |
| v0.1.0   | Awakening — integrated gameplay, balance and onboarding              | Planned      |

## Open design and scope guard

Open topics include advanced discovery, exceptional refinement details, concurrent actions, skill forgetting, exact rarity ceilings, evolution inheritance, racial/class XP, System Assessment, aging, economy and travel details, knowledge and Identify, techniques, social encounters, equipment, combat and death consequences. Class-specific slots are not approved. MMO-style progression does not imply multiplayer; PvP and permadeath are not planned. Use stable IDs, data-driven definitions, versioned saves and multiple viable paths. Add infrastructure in response to demonstrated needs rather than speculative complexity.

*Your path remains unwritten.*
