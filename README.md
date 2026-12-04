# Semitae Vitae

> Working game design — December 2026. Confirmed concepts are distinguished from proposals. This document does not imply that any mechanics have been implemented.

## Vision

A LitRPG-inspired idle RPG in which a newly minted adventurer gains access to the System in a small village. Actions lead to skill discovery, skills shape class identity, and character progression opens a wider world.

Inspirations: Melvor Idle (interconnected idle skills), Theory of Magic (action discovery and prerequisites), World of Warcraft (classes, professions and world progression), Scapewatch: Idle MMO (long-term adventure), Archmage Idle (magical specialization), and the racial progression of Elydas.

## Established design

- The player begins in a small village with access to the System.
- Performing actions can generate skill offers.
- Initially, the player has ten skill slots; later expansion is possible.
- Players may accept or decline offered skills. Declined skills enter a declined bank.
- Declined skills can be offered again through relevant actions at a lower discovery threshold. The bank does not permit direct selection.
- Class acquisition becomes available once all ten skill slots are filled. The class is defined by the acquired skills.
- Racial progression: Red, Orange, Yellow, Green, Blue, Indigo, Violet, White. Each tier spans levels 1–100; the player starts at Red level 1.
- Skill rarity: Common, Uncommon, Scarce, Rare, [name pending], Legendary, Mythic, Pinnacle. Epic is the proposed fifth rarity.
- Skills have levels 1–100 with advancement gates at 50, 75 and 100. Exact gate requirements and evolution rules remain undecided.

## Proposed design principles

- Discovery over upfront selection; actions determine character identity.
- Active discovery, idle mastery.
- Meaningful specialization through limited skill slots.
- Interconnected systems with a growing world and multiple viable playstyles.
- Basic actions may be performed without the corresponding skill; skills improve efficiency and unlock more advanced actions.
- Track discovery progress separately from skill experience. Multiple actions may contribute to a single skill.
- Use skill affinity tags and weighted requirements to determine eligible classes rather than exact ten-skill recipes.
- Keep racial experience distinct from skill experience; consider noncombat racial advancement.
- Consider branching skill evolution at mastery; rarity upgrades and level resets are not yet decided.

## Starting village (proposed)

| Location | Opportunities |
| --- | --- |
| Village square | NPCs, quests, System introduction |
| Training yard | Weapon practice, exercise, defense |
| Woodlands | Woodcutting, foraging, exploration |
| Blacksmith | Smithing, repairs, tools |
| Library | Study, magical theory, knowledge |
| Herbalist | Herbs and remedies |
| General store | Buying and selling |
| Home or inn | Rest, meditation, cooking |
| Outskirts | Weak monsters, hunting, exploration |

Example discovery loop: chop wood without a skill; accumulate discovery progress; receive a Woodcutting offer; accept to occupy a slot and gain skill XP from future chopping, or decline and rediscover through further chopping. Thresholds such as 25 initial actions and 10 repeat actions are illustrative only.

## Implementation plan (proposed, not started)

- [ ] 0. Audit existing code, saves, UI and data; choose what to retain and confirm platform/technology. Preserve the existing version before major changes.
- [ ] 1. Build a minimal playable loop: character state, one village location, timed repeatable action, resource output, discovery progress, skill offer, accept/decline, ten-slot display, declined bank and reduced rediscovery threshold.
- [ ] 2. Add save/load, versioned state, deterministic action resolution and basic tests. Define offline progression and pending-offer behavior before enabling offline rewards.
- [ ] 3. Expand to a small village slice with gathering, training and study actions; add inventory and prerequisites. Make content data-driven using stable IDs.
- [ ] 4. Implement skill XP, levels and gate state; test at levels 50, 75 and 100. Add racial XP and tier transitions once advancement rules are agreed.
- [ ] 5. Provide at least ten discoverable skills plus alternatives. Add affinity tags, class eligibility and class acquisition after ten accepted skills. Test mixed and specialized builds.
- [ ] 6. Expand combat, crafting, equipment, quests, locations and evolution only after the core loop is enjoyable.
- [ ] 7. Balance progression, offline caps, accessibility, save migrations and long-term content.

### First milestone acceptance criteria

A new Red level 1 character has ten empty slots. A repeatable action generates resources and eventually a skill offer. Declining records the skill without consuming a slot; further relevant actions can trigger a new offer at a lower threshold. Accepting occupies exactly one slot, prevents duplicate acquisition and enables skill experience. Saving and reloading preserves state. No direct selection from the declined bank is possible.

## Decisions to discuss

- Are skill slots permanent, or can skills be abandoned, merged or replaced? What are the costs?
- Are discovery thresholds visible, hidden, deterministic or partly random?
- Do offers interrupt idle actions, remain pending, or expire? How are offline offers handled?
- Can multiple actions run simultaneously? Are active and passive action queues distinct?
- Does rarity describe innate skill potential, evolution stage, or both? Can a skill skip rarities?
- What happens at each gate, and does evolution reset skill level?
- What awards racial XP, and are tier breakthroughs automatic or conditional?
- Does the System assign a class or offer a choice of eligible classes? How are later skill changes handled?
- What are the initial race, attributes, resource pools, and starting inventory?
- What technology and existing project components should be retained?

## Scope guard

Start with the discovery loop rather than building a full MMO, combat engine, or hundreds of skills. MMO-style progression does not establish a multiplayer requirement. No production code or additional project files are created by this design draft.
