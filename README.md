# Semitae Vitae: Paths Unwritten

> Design foundation — December 2026. Current release: v0.0.2 — System Integration. Design decisions below do not imply implementation.

**You are not defined by the System. The System reflects what you have become.**

[Play / landing page](https://synapseinteractivellc.github.io/SemitaeVitae/) · [Principles of Ascension](docs/principles-of-ascension.html)

## Vision

A LitRPG-inspired idle RPG where actions reveal skills, skills shape class identity, and progression opens a wider world. Preparation, advancement and discovery are equally legitimate approaches; none is a formal selectable path. The System facilitates growth and individuality while rewarding mastery, experimentation and calculated risks rather than stagnation.

Inspirations: Melvor Idle, Theory of Magic, World of Warcraft, Scapewatch: Idle MMO, Archmage Idle, Elydes, Carve the Lay and The Legend of Randidly Ghosthound.

## Character creation and world

- Coming-of-age awakening in an established System world; every character begins at age 16, Human, Red level 1, Unclassed, with ten empty general skill slots.
- Player names their character during the System introduction. Future racial evolutions and prestige starting races are possible, not initial requirements.
- The starting village serves as the tutorial through exploration and actions. Character creation presentation is agreed in principle; validation, starting inventory and exact resource values remain open.

## Race, class and skill progression

| Racial tier | General skill slots | Racial levels |
|---|---:|---|
| Red | 10 | 1–100 |
| Orange | 12 | 1–100 |
| Yellow | 14 | 1–100 |
| Green | 16 | 1–100 |
| Blue | 18 | 1–100 |
| Indigo | 20 | 1–100 |
| Violet | 22 | 1–100 |
| White | 24 | 1–100 |

Race and class progress independently. Classes use the same tier/level structure, starting at Red 1. At level 100, eligible class evolution advances to level 1 of the next class tier; no mid-tier class evolution is planned. Rarity is independent of tier and need not increase at each evolution.

Skill and class rarity ladder: Common, Uncommon, Scarce, Rare, Epic (working name), Legendary, Mythic, Pinnacle. Skills have levels 1–100 with gates at 50, 75 and 100. Gate conditions and level inheritance remain open.

Rarity ceilings constrain skills and classes by progression tier; racial tier is the preferred primary ceiling so Unclassed preparation remains viable. Red should permit at most Rare skills, with Rare or Epic under consideration for classes. Exact ceilings and the role of class tier are TBD. Legendary skills are not available to Red Humans. Exceptional discoveries must respect ceilings; prerequisites may be discovered before acquisition is possible.

### Discovery and merging

- Basic actions can be performed without skills. Discovery progress is separate from skill XP; relevant actions can trigger skill offers.
- Accepting a skill occupies a slot. Declining records it in a bank; further relevant actions can rediscover it at a reduced threshold. No direct selection from the bank.
- Skills improve contextual effectiveness and unlock actions/techniques. Techniques need not consume skill slots.
- Skill merging is core: compatible skills can consolidate into one, freeing slots. Level thresholds, synergy tags, accomplishments and other prerequisites determine eligibility. Both System offers and player-initiated merger proposals are supported in the design.
- Prefer authored, data-driven outcomes with flexible tag requirements rather than arbitrary procedural combinations. Preserve skill ancestry and significant accomplishments as the preferred architecture.
- Natural, exceptional and transcendent skill evolution paths are supported. Rare circumstances may enable extraordinarily unlikely advancement (one-in-a-trillion or rarer as a design aspiration, not a fixed RNG roll). Skill rarity ceilings still apply.
- Merger/evolution level inheritance, exact thresholds, proposal validation and abandonment rules remain open.

### Class acquisition and evolution

Initial class eligibility requires ten occupied skill slots (not merely ten historically acquired skills). If a merger frees slots before acquisition, refill them. Whether later racial expansion changes this initial threshold is open. Offer approximately 5–7 eligible classes, potentially more, based on skills, rarity, mastery, ancestry, attributes and accomplishments. Player chooses; class is retained even if skills later change. Subsequent development informs class evolution choices at tier boundaries.

Higher-rarity classes provide stronger structured attribute growth. Early acquisition offers immediate growth, accelerated experience and class-exclusive training, discoveries, mergers and content. Delayed acquisition offers superior starting-class opportunities through preparation. Both should remain viable.

Example: Basic Sword + Basic Footwork + Danger Sense trained to 50 or 75 and a qualifying trigger may merge into Uncommon Aware Swordsman. After filling the remaining nine slots, a player might qualify for Elite Swordsman as well as Warrior. An early Warrior can instead develop through class-exclusive opportunities and evolve at the next tier. Names and thresholds are illustrative. Retroactive class growth versus evolution compensation remains open.

### Experience

Skill level gains, successful crafts and combat can award race/class experience; failed crafts award substantially less. Players choose the percentage split between race and class once classed. Exact XP formulas, pre-class allocation, tier breakthrough conditions and consequences of large race/class disparities remain open. Skill XP is tracked separately.

## Attributes

Twelve core attributes, organized into physical and mental domains:

| Physical | Function | Mental | Function |
|---|---|---|---|
| Vitality (VIT) | Health and recovery | Resistance (RES) | Magical/supernatural defense |
| Endurance (END) | Stamina and durability | Willpower (WIL) | Mental resilience and persistence |
| Strength (STR) | Physical force | Intelligence (INT) | Reasoning, learning, magical power |
| Agility (AGI) | Movement and action speed | Wisdom (WIS) | Insight and mana efficiency |
| Perception (PER) | Awareness and detection | Control (CON) | Precision and manipulation |
| Reaction (REA) | Reflexes and response | Focus (FOC) | Sustained concentration |

- Natural effort increases relevant attributes up to a natural-growth allowance per racial tier. Unused allowance carries forward in full; it is not lost on advancement. This allowance is separate from other attribute sources. Exact caps and training curves TBD.
- Race grants free points, structured gains or a combination (distribution TBD). Class grants structured gains specific to the chosen class and its rarity.
- Equipment can modify actual attributes; temporary buffs/debuffs may also do so.
- Skills do not ordinarily grant global attribute increases. They modify effective attributes only for applicable actions. Swordsmanship may improve Agility utilization when swordfighting, not when running.
- Preferred calculation architecture: base = permanent sources; current = base plus equipment and temporary modifiers; effective = current adjusted by relevant action-specific skill modifiers. Stacking rules and coefficients TBD.
- Health, Stamina and Mana are derived resources; formulas TBD. Attribute evolution is deferred.

## System Assessment and time

Track age and elapsed in-world time from the start; exact clock model remains open. Prefer activity-based or hybrid time so inactivity outside the game does not unfairly age a character. Offline progression and time accounting require explicit rules.

Preferred future mechanic: System Assessment rather than a rigid age penalty. The System evaluates meaningful development, mastery, discoveries, mergers, accomplishments and challenges relative to a character's stage. Age may inform expectations, but a productive Unclassed scholar should not be treated as stagnant solely for remaining Unclassed. A character who repeats trivial activities without development may face warnings and eventually diminishing returns. Reward calculated risks, not reckless behavior or compulsory combat. Noncombat progress counts.

Assessment criteria, time windows, warnings, penalties, recovery and anti-exploit rules require design and balancing. Track relevant history early; leave assessment penalties disabled until sufficient content and testing exist. Lifespan extension and age-related consequences are future possibilities; no forced retirement or permanent age-related death planned for the initial game.

## Starting village (proposed)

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

- [ ] Audit existing code and preserve the prior version; retain the Genesis landing and shared design tokens/footer.
- [ ] Character creation, versioned character state, age/time fields, attribute source tracking and save/load.
- [ ] Main interface, ten-slot display, village navigation, inventory and timed actions.
- [ ] Discovery, accept/decline, declined bank, reduced rediscovery thresholds and deterministic action resolution.
- [ ] Skill XP, gates, contextual modifiers, tags, ancestry and merger eligibility/proposals.
- [ ] Race/class XP, split, tier transitions, rarity ceilings, class choice and structured growth.
- [ ] Expand crafting, combat, equipment, quests, locations and evolution.
- [ ] Balance offline progression, save migrations, accessibility and long-term content; prototype System Assessment after sufficient content exists.

First playable milestone (v0.1.0 — Awakening): a named Red 1 Human begins with ten empty slots, performs a repeatable action, receives a skill offer, accepts or declines it, can rediscover declined skills through actions, and retains state after reload. No duplicate acquisition or direct bank selection. Later milestones expand progression; not all core mechanics must ship in Awakening.

## Open implementation decisions

Discovery visibility/randomness, pending offers and offline behavior, concurrent actions, skill abandonment, merger level inheritance, exact rarity ceilings, racial and class XP formulas and disparity, starting stats/resources, growth rates, class evolution compensation, System Assessment and time scaling. Class-specific slots are not approved; the confirmed general slot progression is 10–24.

## Scope guard

Build the discovery loop first. MMO-style progression does not establish a multiplayer requirement. Use stable IDs, data-driven definitions and versioned saves. Preserve multiple viable paths without requiring a perfect start. See the [Principles of Ascension](docs/principles-of-ascension.html) for the internal design compass.

## System Integration prototype

Character naming, local save/load, character overview, ten empty skill slots and village navigation are implemented in the static browser prototype. Attributes start at 10 and resource maxima are provisional (Health 110, Stamina 100, Mana 80). No action simulation, experience, aging, assessment or skill discovery is implemented yet. Saves are local to the browser and origin.
