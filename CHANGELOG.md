# Changelog

## v0.0.6.1 — Foundations (unreleased)

Foundations preserves Growth’s playable skills and activities while preparing the game for a larger world.

- Named the starting village Gwendon. Its nine existing sites, five available and four locked, retain the same activities.
- Added restoration of interrupted activity cycles, automatic recovery and sleep. Time away still credits the Time Bank.
- Separated permanent accomplishments from current ownership, the Journal and the System Log.
- Moved skill, refinement, activity and location definitions to validated JSON with shared registries, derived indexes and an explicit publication manifest.
- Added local authoring templates, isolated previews, diagnostics, generated reference documentation and regression checks.

**Save notice.** Foundations starts with a new schema 2 character. Growth’s existing save stays in its original slot and is not imported. No new playable skills, mergers, evolutions or worldbuilding content are included.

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

### Looking ahead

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

Known limitations: no skill discovery or rewards yet; active sessions do not survive reload; multiple tabs can conflict; age remains static.

## v0.0.2 — System Integration

- Character naming, local save/load, character overview and ten skill slots.
- Starting village navigation and locked future locations.
- Shared footer and Principles of Ascension page.

## v0.0.1 — Genesis

- Initial landing page, visual identity and GitHub Pages deployment.
