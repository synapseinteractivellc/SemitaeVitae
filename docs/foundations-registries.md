# Foundations · Milestone 4 review

The [Milestone 3 pipeline](foundations-content.md) now publishes registry metadata through the existing release manifest. Gameplay still reads the original Growth definitions. The new catalog contains no playable skills, activities or locations.

## What's registered

| Domain | Count | Contract |
|---|---:|---|
| [Classification](../content/registries/classifications.json) | 9 | The eight Volume I classifications plus Magical for the existing Growth vocabulary |
| [Tag](../content/registries/tags.json) | 88 | Volume I labels and existing Growth tags, deduplicated by ID. Descriptive only. |
| [Attribute](../content/registries/attributes.json) | 12 | Physical or mental group and unique three-letter abbreviation |
| [Rarity](../content/registries/rarities.json) | 8 | Unique rank and existing Growth base and per-level coefficients |
| [Tier](../content/registries/tiers.json) | 8 | Red through White in the roadmap's order, independent of rarity |
| [Effect](../content/registries/effects.json) | 25 | Seven existing identifiers mapped to four Growth modifiers, plus 18 inactive identifiers |
| [Qualification](../content/registries/qualifications.json) | 14 | Two logical operators and the twelve existing Growth requirement handlers |

The tier list covers the eight documented progression tiers. Growth's separate biological constants, including the Divinity entry, remain unchanged. Magical and provisional tag labels such as Posture are available as vocabulary only. No new skills are approved for play by registering a term.

Identifiers are scoped by domain. For example, `tag:speed` and `effect:speed` are independent records. Attribute IDs retain the exact case of Growth save and requirement keys such as `Strength`. Other IDs start lowercase. Typed references use a type and ID together. In fields that always target a single domain, the field supplies the type. Each active record must be explicitly listed in [release.json](../content/release.json).

## Skill metadata

The following example illustrates fields inside a skill's data object. The activity ID is illustrative and must exist in the same compiled catalog. This is a validation example only.

```json
{
  "discoveryThreshold": 100,
  "classification": { "primary": "physical", "secondary": ["survival"] },
  "tags": ["mobility", "speed"],
  "rarity": "common",
  "attributeInfluence": {
    "primary": ["Endurance"],
    "secondary": ["Agility"],
    "tertiary": []
  },
  "effects": ["efficiency", "accuracy"],
  "contexts": [
    { "effectId": "efficiency", "activityId": "exampleActivity" }
  ]
}
```

One primary classification is required. Secondary classifications cannot repeat it or one another. Attribute influence groups must be disjoint. No influence formula is assigned. Tags neither select handlers nor substitute for requirements. An effect must be listed on the skill before a context may link it to an activity. Discovery and XP contributions remain separate from these links.

An effect with publication status `active` and implementation `inactive` is a known name with no operating behavior. It cannot specify a handler or be bound to an activity. Only registered Growth bindings may name existing handlers. The engine still calculates every bonus from the existing skill profiles. This milestone introduces no transfer coefficients, effect allocations or new mechanics.

## Qualification rules

A skill, activity or location can carry an optional requirement tree. Use `all` for AND and `any` for OR. Groups must contain at least one rule. Every branch is checked during compilation, including alternatives the engine might skip at runtime.

```json
{
  "type": "all",
  "rules": [
    { "type": "attribute", "attribute": "Strength", "min": 20 },
    {
      "type": "any",
      "rules": [
        { "type": "natural", "attribute": "Reaction", "min": 2 },
        { "type": "mastery", "skillId": "exampleSkill" }
      ]
    }
  ]
}
```

| Basis | Types | Meaning |
|---|---|---|
| Current | skill, skillLevel, refinement, dedication | Owned skill state or effort at the supplied skill's gate |
| Historical | highestSkillLevel, mastery, historicalRefinement, activityCount, merger, evolution | Recorded achievements or completed cycles, independent of current possession |
| Natural | natural | Earned natural increases alone |
| Permanent | attribute | Innate, natural, racial and class totals, excluding temporary and equipment bonuses |

The [validator](../tools/registries.mjs) checks argument shapes against Growth's existing evaluator. Authored refinement checks name the skill and a choice from its declared refinementChoices. These names mirror Growth for testing. Full refinement definitions and permanent refinement IDs belong to skill migration. Merger and evolution checks describe history only. Recipe references and new progression systems remain deferred.

## Repeating the checks

Run `npm run check` for bundle freshness, Node tests and the deterministic benchmark. Run `node tests/skills-browser.cjs` separately with Playwright and Chrome available. For individual registry diagnostics run `node --test tests/registries.test.mjs`.

The [registry tests](../tests/registries.test.mjs) exercise validated rules against the existing Growth evaluator in isolated character scenarios. They compare all 800 rarity and level combinations against Growth. The [CLI tests](../tests/content.test.mjs) deliberately break an activity reference and a classification after a successful build. The previous bundle survives, but checking or staging invalid inputs fails. Restoring valid inputs permits staging.

The Pages verification job checks the committed bundle, runs tests and stages into a fresh _site directory. Staging independently recompiles the current sources, compares the bytes before copying and checks the staged bundle again. Only successful verification can upload the run-specific artifact. Deployment requires the verification job to succeed. Local staging checks are distinct from running GitHub Actions. No public deployment is needed for this review.
