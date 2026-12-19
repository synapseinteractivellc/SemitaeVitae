# Foundations · Milestone 3 review

## What to verify

Growth still supplies all ten playable skills, six activities and nine locations. The new catalog loads alongside it with zero entries. Nothing reads the new definitions to calculate gameplay. The two deferred scripts in game.html work under both file URLs and GitHub Pages.

The testable outcome is a reproducible path from modular JSON to a validated, read-only browser catalog. The initial schema covers a narrow slice of skills, activities and locations to prove cross-domain references. It is intentionally incomplete for gameplay. Registries, authoring defaults, full definitions and gameplay migration belong to subsequent reviews.

## Run locally

Use Node 22 and npm in the repository root. On Windows, use npm.cmd if PowerShell blocks npm.ps1.

| Command | Result |
|---|---|
| `npm ci --ignore-scripts` | Install the locked development tools on a fresh checkout |
| `npm run content:validate` | Validate all authoring inputs without writing files |
| `npm run content:build` | Validate, compile and replace the generated bundle locally |
| `npm run content:check` | Compare the committed bundle byte for byte with a fresh in-memory build |
| `node --test tests/content.test.mjs` | Run the content tests including deliberate failures in isolation |
| `npm run check` | Check bundle freshness, all Node tests and the Growth benchmark |
| `node tests/skills-browser.cjs` | Run the separate [Chrome checks](foundations-baseline.md) with Playwright available |

Players opening game.html do not need npm. Review generated changes alongside their sources. The build never rewrites a source or a save.

## Source and release rules

The CLI reads only [content/](../content/), recursively. Only regular UTF-8 JSON files are accepted. Keep notes elsewhere. The root [release.json](../content/release.json) lists explicit typed references to publish. Every other JSON file is a module. A module declares schemaVersion 1, purpose, type and a nonempty definitions array. File and folder names are organizational only.

Each definition requires a permanent ID, nonblank name, status and domain-specific data. IDs are unique within a domain. They begin with a lowercase letter and can contain letters, digits and dot-separated segments. References use type and ID together. Renaming or moving a source file leaves identity unchanged.

| Status | Validated | Permitted in release list |
|---|---|---|
| draft | Yes | No |
| approved | Yes | No |
| active | Yes | Required |

Only modules marked `game` are permitted in the production source tree. Demonstration and synthetic modules fail validation there, even when marked active. Examples live under [tests/fixtures/content/](../tests/fixtures/content/). The tests change purpose only on isolated copies, exercise a temporary build and leave production untouched. Release list entries cannot override readiness. Active definitions may reference only other active definitions. All statuses must resolve references. Keep partial design prose outside the compiled source tree until it satisfies the schema.

### Follow the example

1. [The example yard](../tests/fixtures/content/world/places.json) references its parent by location ID and an activity through a named offering. A root explicitly uses null for its parent. Containment cycles, missing parents and duplicate offering IDs fail. Offering IDs are globally unique in this initial schema.
2. [The example activity](../tests/fixtures/content/activities.json) references a skill and specifies discovery and experience independently. Zero is explicit. Omitting either rate is an error.
3. [The example skill](../tests/fixtures/content/skills.json) supplies a positive discovery threshold. It is unrelated to the approved Diversity catalog.

An authored location can refer to existing places and activities in one file without editing the parent or activity. Publishing a new active definition also requires the release list entry. No location UI or new traversal behavior is introduced here.

## Validation and compilation

[The schema](../schemas/content.schema.json) uses JSON Schema draft 7 with strict Ajv validation. The parser rejects comments, trailing commas and repeated JSON keys. No defaults, type coercion or unknown properties are accepted. The compiler checks identity, target type, references, readiness and parent chains after reading definitions, so forward references are allowed.

Failures stop at the first error with a nonzero exit. Paths use zero-based JSON array indexes. A missing skill in the isolated activity example produces the following diagnostic.

```text
Content build failed: activities.json | activity:exampleActivity | /definitions/0/data/contributions/0/skill/id | Unknown reference skill:missing
```

Syntax errors include line and column and the closest identifiable property. Document-level errors use a document or module label when no definition can be identified. Fix the reported error and rerun validation.

Records sort by type and ID. Object keys sort recursively. Authored array order inside a definition is preserved. No clock, machine path or input traversal order enters the output. The build writes UTF-8 with LF line endings through a temporary file after validation succeeds. A stale bundle fails the check. A failed build leaves the last good bundle in place.

The browser API exposes `SemitaeContent.get(type, id)`, `list(type)`, `size` and `schemaVersion`. The index is private. Returned records are deeply frozen. A missing lookup returns undefined. Character progress remains separate.

## Review boundary

The local workflow change adds validation and regression checks before a future deployment. Staging uses a fresh _site directory and copies only the three public HTML pages and their linked scripts and styles. Source JSON, test fixtures, tools, packages and review docs stay outside the Pages artifact. The repository itself remains public. Future image, audio or other assets will need explicit staging support.

The empty production catalog assertion in the tests is intentional for this milestone. Update that assertion during the first approved content migration. No deployment or release number change is part of this review.
