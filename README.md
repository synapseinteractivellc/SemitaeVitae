# Semitae Vitae: Paths Unwritten

> Design foundation — December 2026. Current release: v0.0.5 — Growth. Design decisions below do not imply implementation.

**You are not defined by the System. The System reflects what you have become.**

[Play / landing page](https://synapseinteractivellc.github.io/SemitaeVitae/) · [Principles of Ascension](docs/principles-of-ascension.html)

For contributors, see the [content authoring guide](docs/content-authoring.md) and [generated content reference](docs/content-reference.md).

## Current release — v0.0.5: Growth

Growth expands Semitae Vitae from skill discovery into meaningful character development. Characters can now improve their skills, naturally develop attributes, overcome breakthroughs, specialize their abilities and achieve mastery.

### Implemented features

- Character creation, local persistence and village navigation.
- Ten general skill slots and ten discoverable Common skills.
- Six repeatable activities with contextual skill discovery and progression.
- Skill acceptance, declining and configurable rediscovery.
- Skill experience, levels 1–100 and rarity-based effectiveness scaling.
- Activity familiarity and diminishing experience returns.
- Natural attribute growth and attribute point allocation.
- Skill breakthroughs at levels 50 and 75.
- Multiple breakthrough qualification paths.
- Hybrid skill refinements and protected inherent proficiency.
- Permanent mastery records and historical qualification support.
- Collapsible skill cards displaying benefits and progression milestones.
- Stamina consumption and configurable automatic recovery.
- Biological fatigue, sleeping and Well Rested benefits.
- World Clock, Time Bank and variable time acceleration.
- Persistent System Log, Journal milestones and character progression.
- Developer diagnostics and progression testing tools.

### Progression philosophy

**Skill level determines proficiency.**\
**Refinement determines expression.**\
**Mastery determines opportunity.**

Characters develop through meaningful effort and experience. Refinements allow individuals to express their proficiency differently, while mastery opens opportunities for future advancement.

### Current limitations

Growth remains an early development release. Available activities primarily provide foundational training. More advanced activities and experience sources will be introduced as combat, gathering, crafting and other systems mature.

Skill mergers, skill evolutions, class acquisition, racial advancement, combat, equipment, quests and aging are not yet implemented. Numerical balance remains provisional and will continue to evolve through playtesting.

### Next release — v0.0.6: Synergy

Synergy will focus on combining and evolving skills, preserving historical accomplishments and opening new paths of character development.

See [CHANGELOG.md](CHANGELOG.md) for the complete release history.

## Vision

A LitRPG-inspired idle RPG where actions reveal skills, skills shape class identity, and progression opens a wider world. Preparation, advancement and discovery are equally legitimate approaches; none is a formal selectable path. The System facilitates growth and individuality while rewarding mastery, experimentation and calculated risks rather than stagnation.

Inspirations: Melvor Idle, Theory of Magic, World of Warcraft, Scapewatch: Idle MMO, Archmage Idle, Elydes, Carve the Lay and The Legend of Randidly Ghosthound.

## Character creation and world

- Coming-of-age awakening in an established System world; every character begins at age 16, Human, Red level 1, Unclassed, with ten empty general skill slots.
- Player names their character during the System introduction. Future racial evolutions and prestige starting races are possible, not initial requirements.
- The starting village serves as the tutorial through exploration and actions. Character naming and validation are implemented; starting inventory and final resource formulas remain open.

## Race, class and skill progression

### Planned racial and class progression

Growth starts characters at Red 1 with ten general skill slots. Racial leveling and classes are future systems. Race and class will progress independently, each with continuous levels across tiers. For example, Red 100 advances to Orange 101. Class evolution is planned at tier boundaries. Rarity is independent of tier and may stay the same after evolution.

| Tier | General skill slots from race | Racial or class levels |
|---|---:|---|
| Red | 10 | 1–100 |
| Orange | 12 | 101–200 |
| Yellow | 14 | 201–300 |
| Green | 16 | 301–400 |
| Blue | 18 | 401–500 |
| Indigo | 20 | 501–600 |
| Violet | 22 | 601–700 |
| White | 24 | 701–800 |

### Skill progression in Growth

Skills have their own levels from 1 to 100. The rarity ladder runs from Common through Uncommon, Scarce, Rare, Epic, Legendary, Mythic and Pinnacle. Only Common skills are currently discoverable.

At levels 50 and 75, the skill pauses XP gain until the player qualifies and chooses a permanent refinement. Other skills continue to progress. Common skills require 600 and 1,800 effective minutes of dedication respectively. Basic Swordsmanship also offers paths through attributes or Footwork.

Refinements preserve inherent benefits. The first choice splits specialization equally between the original effects and the chosen focus. The second allocates 20% to the original and 40% to each choice. A qualified focus can be selected twice. Gathering and Conditioning have active tradeoffs. Other specializations are marked inactive until their systems exist.

At level 100, mastery ends ordinary skill XP and records the achievement without adding power. The character retains highest levels, refinement history and mastery independently of the active skill slots.

### Proposed rarity ceilings

Rarity ceilings are planned to constrain skills and classes by progression tier; racial tier is the preferred primary ceiling so Unclassed preparation remains viable. Red should permit at most Rare skills, with Rare or Epic under consideration for classes. Exact ceilings and the role of class tier are TBD. Legendary skills are not available to Red Humans. Exceptional discoveries must respect ceilings; prerequisites may be discovered before acquisition is possible.

### Discovery in Growth

- Basic actions can be performed without skills. Discovery progress is separate from skill XP; relevant actions can trigger skill offers.
- Accepting a skill occupies a slot. Declining records it in a bank; further relevant actions can rediscover it at 50% of the original threshold. After the second decline, rediscovery is suspended until manually enabled. Players can toggle rediscovery after any decline; suspended skills retain progress but earn no new points. No direct selection from the bank.
- Completed activity cycles can reveal multiple skills. Accepting an offer starts the skill at level 1. Current skills are Basic Swordsmanship, Unarmed Combat, Footwork, Running, Conditioning, Gathering, Observation, Meditation, Concentration and Mana Sense.

### Synergy design — planned for v0.0.6

- Each contributing skill must be at least level 10. Compatibility and recipe qualifications also apply. Some opportunities may require mastery.
- A merged skill inherits the lower of the arithmetic mean and median of its contributors’ levels, rounded down and capped at 50. For example, levels 10, 20 and 90 yield level 20.
- The recipe and qualifications determine rarity. The merged skill must earn its own breakthroughs and refinements. Previous mastery and refinements remain part of its ancestry.
- Mergers will consolidate skills and free slots. System offers and player proposals are planned. Evolution paths and their inheritance rules still need design.

### Class acquisition and evolution — planned

Initial class eligibility requires ten occupied skill slots (not merely ten historically acquired skills). If a merger frees slots before acquisition, refill them. Whether later racial expansion changes this initial threshold is open. Offer approximately 5–7 eligible classes, potentially more, based on skills, rarity, mastery, ancestry, attributes and accomplishments. Player chooses; class is retained even if skills later change. Subsequent development informs class evolution choices at tier boundaries.

Higher-rarity classes provide stronger structured attribute growth. Early acquisition offers immediate growth, accelerated experience and class-exclusive training, discoveries, mergers and content. Delayed acquisition offers superior starting-class opportunities through preparation. Both should remain viable.

Example: Basic Sword + Basic Footwork + Danger Sense trained to 50 or 75 and a qualifying trigger may merge into Uncommon Aware Swordsman. After filling the remaining nine slots, a player might qualify for Elite Swordsman as well as Warrior. An early Warrior can instead develop through class-exclusive opportunities and evolve at the next tier. Names and thresholds are illustrative. Retroactive class growth versus evolution compensation remains open.

### Race and class experience — planned

Skill level gains, successful crafts and combat can award race/class experience; failed crafts award substantially less. Players choose the percentage split between race and class once classed. Exact XP formulas, pre-class allocation, tier breakthrough conditions and consequences of large race/class disparities remain open. Skill XP is tracked separately.

## Attributes

Growth tracks twelve attributes. The table describes their intended roles, including future combat and magic systems.

| Physical | Function | Mental | Function |
|---|---|---|---|
| Vitality (VIT) | Health and recovery | Resistance (RES) | Magical/supernatural defense |
| Endurance (END) | Stamina and durability | Willpower (WIL) | Mental resilience and persistence |
| Strength (STR) | Physical force | Intelligence (INT) | Reasoning, learning, magical power |
| Agility (AGI) | Movement and action speed | Wisdom (WIS) | Insight and mana efficiency |
| Perception (PER) | Awareness and detection | Control (CON) | Precision and manipulation |
| Reaction (REA) | Reflexes and response | Focus (FOC) | Sustained concentration |

- Each attribute starts at 10. Relevant activities can grant up to three natural increases per attribute at Red. Characters start with two free points. Allocations count separately from natural growth.
- Permanent requirements use innate, natural, racial and class sources. Natural requirements count only natural growth. Equipment and temporary modifiers are excluded from both.
- Skills affect relevant activities through training, stamina efficiency, recovery or action speed. Provisional resource maxima are 110 Health, 100 Stamina and 80 Mana.
- Future tiers will carry forward unused natural growth allowances. Racial progression, structured class gains, equipment and attribute evolution remain planned.

## System Assessment and time

The world clock begins on Day 1 at 08:00 and advances at ten world seconds per real second while the game is visible, including idle time. Hidden and closed sessions do not advance world time; instead they accumulate real seconds in a Time Bank capped at 24 hours. Acceleration rates are 1×, 2×, 5× and 10×; only bonus time is charged to the bank. Depletion and returning from a hidden tab restore 1× unless manually paused. Manual pause freezes world time, actions and resource changes without accumulating bank time while visible; it persists across reloads and tab switching. Pending skill offers also freeze simulation. Age is stored but does not yet advance.

Fatigue reduces effectiveness. Players can set automatic stamina recovery and sleep preferences. Sleep advances world time without spending the Time Bank. Sufficient sleep grants Well Rested. The recent System Log retains 50 entries and the Journal preserves milestones.

Saves use browser storage for the current origin and retain schema 1. Manual saves, 30-second autosaves and milestone saves preserve progression. Active sessions end on reload. Simultaneous tabs can overwrite one another’s saves.

Preferred future mechanic: System Assessment rather than a rigid age penalty. The System evaluates meaningful development, mastery, discoveries, mergers, accomplishments and challenges relative to a character's stage. Age may inform expectations, but a productive Unclassed scholar should not be treated as stagnant solely for remaining Unclassed. A character who repeats trivial activities without development may face warnings and eventually diminishing returns. Reward calculated risks, not reckless behavior or compulsory combat. Noncombat progress counts.

Assessment criteria, time windows, warnings, penalties, recovery and anti-exploit rules require design and balancing. Track relevant history early; leave assessment penalties disabled until sufficient content and testing exist. Lifespan extension and age-related consequences are future possibilities; no forced retirement or permanent age-related death planned for the initial game.

## Starting village

The Training Yard offers sword practice, unarmed practice and running. Gather fallen branches in the Woodlands, or meditate and rest at home. One activity runs at a time while you browse other panels. Material rewards are still planned.

### Proposed village opportunities

| Location | Opportunities |
|---|---|
| Village square | NPCs, quests, System introduction |
| Training yard | Weapon practice, exercise, defense |
| Woodlands | Woodcutting, foraging, exploration |
| Blacksmith | Smithing, repairs, tools |
| Library | Study, magical theory, knowledge |
| Herbalist | Herbs and remedies |
| General store | Buying and selling |
| Home or inn | Rest, meditation, cooking |
| Outskirts | Weak monsters, hunting, exploration |

## Implementation roadmap

| Release | Milestone | Status |
|---|---|---|
| v0.0.1 | Genesis — landing page | Complete |
| v0.0.2 | System Integration — character and village interface | Complete |
| v0.0.3 | First Steps — actions, history, time and persistence | Complete |
| v0.0.4 | Discovery — skill offers, slots and declined bank | Complete |
| v0.0.5 | Growth — skill progression, attributes, refinement, mastery and recovery | Complete |
| v0.0.6 | Synergy — mergers and evolution | Next |
| v0.0.7 | Identity — class acquisition and progression | Planned |
| v0.1.0 | Awakening — cohesive playable milestone | Planned |

Awakening is planned to bring the existing discovery and growth systems together with later progression features in a cohesive playable milestone.

## Open implementation decisions

Advanced discovery prerequisites, concurrent actions, skill abandonment, evolution level inheritance, exact rarity ceilings, racial and class XP formulas and disparity, growth rates, class evolution compensation, System Assessment, aging and final resource balancing. Class-specific slots are not approved; the confirmed general slot progression is 10–24.

## Scope guard

MMO-style progression does not establish a multiplayer requirement. Use stable IDs, data-driven definitions and versioned saves. Preserve multiple viable paths without requiring a perfect start. See the [Principles of Ascension](docs/principles-of-ascension.html) for the internal design compass.
