# Changelog

## v0.0.6.2.7 — Quality of Life (2026-12-21)

- Added five browsing regions, breadcrumbs and direct links to active and suspended work.
- Added responsive cards, sticky desktop panels and Quick Inventory with the ten most recent item types. Multi-output batches list the primary item first. Gold remains locked.
- Added drag handles, accessible skill ordering controls and a collapsible Declined Skill Bank. Existing saves keep their skill order and start with empty acquisition history. Gameplay balance is unchanged.

## v0.0.6.2.6 — Into the Wilds (2026-12-21)

- Added Tracking, Hunting and Trapping. Diversity now has 53 Common skills, 141 activity configurations and 62 item types.
- Connected Woodland Meadows and Hunting Grounds to Woodland Trails. Deep Woodlands remains locked. Horned Rabbits are unavailable.
- Added three tracking exercises, five hunting and trapping configurations, and contextual wildlife success bonuses. Failed attempts still grant progression.
- Added five examinable carcass types and five processing recipes. Skinning produces hides and a skinned carcass together. The Tavern accepts skinned rabbits, skinned deer and whole pheasants.
- Preserved independent facility processing and the schema 2 save slot. Combat, Live Capture, concurrent traps and wildlife simulation remain deferred.

## v0.0.6.2.5 — The Village Artisan (2026-12-21)

- Added Leatherworking, Tailoring, Cooking, Alchemy, Enchanting, Jewelcrafting, Farming, Skinning and Butchering. The catalog now has 50 Common skills, 128 activity configurations and 57 items.
- Added the Farmlands, Tannery, Tailor’s Workshop, Tavern and Jeweler’s Workshop with two-way travel times. Added copper, gemstone searches, alchemy and enchanting practice at existing sites.
- Connected harvests, hides, meat, fish, herbs, foraged ingredients, metals and gemstones to recipes. Added 33 examinable item types.
- Grouped recipes into product selectors with owned quantities, output, time, resource costs and maximum production. Existing smithing and woodworking recipes retain their IDs and history.
- Kept schema 2 saves. Switching previews leaves active and suspended work intact. Item use, equipment, quality and functional enchantments remain deferred.

## v0.0.6.2.4 — Mind and Mana (2026-12-20)

- Added Visualization, Listening, Mana Control, Mana Infusion, Ritualism, Soul Awareness and Identify. Gwendon now offers 41 Common skills and 91 activity configurations.
- Opened the Library, Mage's Workshop and Temple. Added six subjects with three approaches, mental rehearsal, mana and ritual exercises, spiritual practice and two listening activities on Woodland Trails.
- Activated Mana and added a separate Focus resource. World time, sleep and dedicated recovery restore them. Independent recovery targets preserve interrupted work.
- Added repeatable Inventory examination. Revealed properties persist by item type without changing possessions.
- Preserved schema 2 characters and their progress. Meditation remains Mental with a Spiritual tag. Spells, functional rituals, persistent infusions and a Knowledge Codex remain deferred.

## v0.0.6.2.3 — Body and Blade (2026-12-20)

- Added seven Martial and six Physical skills, bringing Gwendon to 34 discoverable Common skills. Footwork is Physical with Martial secondary and retains its identity.
- Expanded the Training Yard into the Martial Yard, Archery Range, Exercise Yard and Obstacle Course. Added swimming at the Riverbank and silent movement on Woodland Trails.
- Added subject and focus selectors to Weapon Practice and Ranged Practice. Each configuration tracks its own history and familiarity. Selections persist separately from active work.
- Opened five specialized drills to everyone. Level 10 learning rules apply independently to each primary skill. The full obstacle course develops six skills at lower individual rates.
- Added iron spears, axes and throwing knives plus wooden bows, shields, arrows and shafts. The facilities supply training gear. Crafted equipment remains a possession.
- Preserved older characters, items, accomplishments and interrupted work. Combat, injuries, drowning and equipment functionality remain deferred.

## v0.0.6.2.2 — The Living Woodland (2026-12-20)

- Added Woodcutting, Woodworking, Herbalism, Foraging, Fishing and Navigation with ordinary refinements. Gwendon now has 21 discoverable Common skills and 27 activities.
- Opened the Logging Grounds, Carpenter’s Workshop, Riverbank, Woodland Trails and Herbalist. Expanded the Woodlands with deadwood, berry, mushroom and root gathering.
- Added ten stackable resources and goods, from logs and planks to medicinal herbs and freshwater fish. Iron daggers and swords now require a carved handle as well as ingots. Nails are unchanged.
- Added success chances for herbs, berries, mushrooms, roots and fishing. Failed attempts still train skills and attributes. The interface reports chance, last result and cumulative successes.
- Preserved existing characters, possessions and completed weapons. Older unfinished weapon orders without a handle stop without consuming materials.
- Trail exploration trains Navigation. Timed travel, new location discovery, depletion, cooking, item use, quality and equipment remain deferred.

## v0.0.6.2.1 — The Working Village (2026-12-20)

- Opened the Iron Mine and Blacksmith with free tools, ore extraction, smelting, forging and carrying. Added weightlifting and physical exercise at the Training Yard.
- Added seven stackable possessions. Gather Fallen Branches now takes two world minutes and two stamina per branch. Production repeats until interrupted or out of ingredients. Materials change hands only on completed cycles.
- Added Mining, Smithing, Lifting, Exercise, Scavenge, Breathing and Balance. Exercise replaces Conditioning and Scavenge replaces Gathering. Renamed Unarmed Combat to Basic Unarmed Fighting.
- Kept ten slots and expanded to fifteen discoverable Common skills and fifteen activities. New skills use proportional 40% inherent and 60% refinable budgets with Balanced at both gates.
- Preserved Foundations saves and partial sessions. Replaced skill specializations convert to Balanced with gate credit retained. Growth remains in its own slot.
- Location selection remains immediate. Travel, equipment, variable yields, material savings and exceptional refinements are deferred.

## Diversity — remaining scope

*Your choices begin to define who you become.*

Body and Blade is the third playable increment. Further updates will address the remaining scope.

- Reconcile the approved catalog of 60 Common skills across 11 classifications; target approximately 30–40 discoverable skills initially.
- Expand Gwendon toward approximately 15–20 accessible locations, with activities driven by meaningful gameplay rather than quotas.
- Revise skill identities: Unarmed Combat to Basic Unarmed Fighting; replace Conditioning with Exercise and Gathering with Scavenge. Adopt a default 40% inherent / 60% refinable allocation with explicit exceptions.
- Introduce simple persistent item quantities and production chains, such as ore → ingots → weapons. Item quality, durability and advanced inventory remain deferred.
- Introduce travel that advances world time through free acceleration without spending the Time Bank. Random encounters remain deferred.
- Expand refinements and breakthrough opportunities; review discovery, XP, familiarity and natural attribute development through playtesting.
- Deliver frequent, tested playable updates rather than an extended local-only content cycle. Future increment scopes remain open.

Skill forgetting, mergers, evolutions, racial/class advancement and combat are outside the initial Diversity scope. See [README.md](README.md) for the current design direction and roadmap.

## v0.0.6.1 — Foundations (2026-12-20)

Foundations preserves Growth’s playable skills and activities while preparing the game for a larger world.

- Named the starting village Gwendon. Its nine existing sites, five available and four locked, retain the same activities.
- Added restoration of interrupted activity cycles, automatic recovery and sleep. Time away still credits the Time Bank.
- Separated permanent accomplishments from current ownership, the Journal and the System Log.
- Moved skill, refinement, activity and location definitions to validated JSON with shared registries, derived indexes and an explicit publication manifest.
- Added local authoring templates, isolated previews, diagnostics, generated reference documentation and regression checks.

Final acceptance: all ten milestones completed; 146/146 automated tests, five browser suites, 14,600 skill effectiveness comparisons, 800 rarity budget comparisons, 20 breakthrough comparisons and 99 XP progression comparisons passed. Deployment succeeded via [GitHub Actions \#29](https://github.com/synapseinteractivellc/SemitaeVitae/actions/runs/50596264033), release commit [`84d4ed9`](https://github.com/synapseinteractivellc/SemitaeVitae/commit/84d4ed98c30a208aafc9355307ae1ca29948558d). Physical mobile-device performance and existing-browser cache behavior remain verification items. See [final acceptance report](docs/foundations-completion.md).

**Save notice.** Foundations starts with a new schema 2 character. Growth’s existing save stays in its original slot and is not imported. No new playable skills, mergers, evolutions or expanded worldbuilding content are included.

## v0.0.5 — Growth (2026-12-12)

*Power is earned through effort and experience.*

Growth introduces meaningful character development beyond skill discovery. Through practice, discipline and understanding, characters can improve their abilities, overcome limitations and begin shaping their individual paths through the System.

### Skill progression

- Added skill experience and leveling from level 1 through 100.
- Introduced rarity-based effectiveness scaling and contextual skill benefits.
- Added activity familiarity and diminishing experience returns.
- Introduced skill breakthroughs at levels 50 and 75.
- Added multiple breakthrough qualification paths through dedication, attributes and complementary skills.

### Refinement and mastery

- Introduced hybrid skill refinements, allowing characters to specialize without sacrificing fundamental proficiency.
- Added protected inherent benefits and configurable specialization effects.
- Added permanent skill mastery records at level 100.
- Established historical qualification support for future mergers, evolutions and class opportunities.

### Character development

- Added natural attribute growth through relevant activities.
- Added attribute point allocation and separate tracking of permanent attribute sources.
- Introduced racial-tier natural growth limits.

### Fatigue and recovery

- Added biological fatigue and activity-dependent effectiveness.
- Introduced sleeping and the Well Rested benefit.
- Added configurable automatic stamina recovery and automatic sleep.
- Integrated recovery mechanics with world time and time acceleration.

### Interface and development tools

- Added collapsible skill cards with detailed benefits, specialization and progression milestones.
- Added breakthrough progress displays and contextual qualification hints.
- Expanded developer diagnostics and progression testing tools.
- Extended System notifications and Journal milestones.

### Looking ahead (historical release notes)

Growth establishes the foundation for v0.0.6 — Synergy, which will introduce skill mergers and evolutions.

Advanced training activities, combat, crafting, gathering expansion and comprehensive progression balancing remain planned for future releases.

**Skill level determines proficiency. Refinement determines expression. Mastery determines opportunity.**

*Your path remains unwritten.*

## v0.0.4 — Discovery (2026-12-04)

- Added ten Common skills, stable skill IDs and hidden duration-weighted discovery progress.
- Added persistent queued System notifications, skill acceptance and declined skill bank.
- Added rediscovery at half the original threshold, automatic suspension after two declines and player-controlled rediscovery preferences.
- Suppressed repeated discovery log entries; retained decline and acquisition logs.
- Added acquisition milestones, newest-first Journal, full-width skill cards and occupancy indicator.
- Added persistent manual pause and interruption-aware Time Bank charging.
- Preserved schema-1 saves and the existing save key.

Known limitations: skill effects, XP, natural growth, class acquisition and special Mana Sense prerequisites are deferred. Active sessions do not survive reload; simultaneous tabs may conflict; age remains static.

## v0.0.3 — First Steps (2026-12-04)

- Added six repeatable location-based actions and a live active-action panel.
- Added proportional stamina consumption and activity-dependent recovery.
- Added persistent lifetime action counts and time invested.
- Added recent System Log and permanent Journal milestones.
- Added World Clock starting at Day 1, 08:00, with 10:1 baseline world time.
- Added a 24-hour Time Bank, offline accumulation and 1×/2×/5×/10× acceleration.
- Added automatic saving and backward-compatible time fields.
- Preserved the existing local save key and schema.

Known limitations: no skill discovery or rewards yet; active sessions do not survive reload; multiple tabs may conflict; age remains static.

## v0.0.2 — System Integration

- Character naming, local save/load, character overview and ten skill slots.
- Starting village navigation and locked future locations.
- Shared footer and Principles of Ascension page.

## v0.0.1 — Genesis

- Initial landing page, visual identity and GitHub Pages deployment.
