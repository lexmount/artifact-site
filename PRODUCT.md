# Product

## In one sentence

artifact-site gives people and their agents a stable address for publishing, reviewing and revising finished pages and documents on their own server.

## Users

- Publishers upload a finished page, build folder, archive or document and choose who can open it.
- Readers open the work in a browser. The sharing policy determines whether a sign-in or passcode is needed.
- Reviewers point to a specific passage, image or PDF region and discuss the version they saw.
- Editors and authorized agents can use that feedback to revise the same site or make an independent copy when their permissions allow it.

## Product Purpose

Keep the address stable while the work evolves. A team can review a fixed draft, publish corrections at `/s/:slug` and still refer to the original discussion. The latest version, the optional official version and a fixed review link serve different purposes. See the [publishing guide](README.md#review-one-version-and-publish-the-next) and [roadmap](ROADMAP.md).

## Brand Personality

Restrained, trustworthy, efficient, like a mature internal tool: moderate information density, clear state, direct actions. The visual baseline is a warm-paper editorial style: serif display type, paper tones, thin rules, no chrome for its own sake.

## Anti-references

- No marketing-style landing pages, glassmorphism, glowing orbs or excessive animation.
- Do not replace user actions with infrastructure jargon; what the user sees is "upload, share, edit, save as", not git/sandbox/template operations.
- Do not reduce the artifact itself to an attachment of chat or version information — the work comes first.

## Design Principles

1. Work first: the first viewport is the real artifact and the direct actions (share, edit, save as).
2. Shortest path: upload to link, view to edit, edit to share — each completes within one explicit action.
3. Preserve the history of each site. The main link follows the latest version. A pinned link keeps its original snapshot, even after a rollback. A fork starts an independent site.
4. Keep previews in a sandboxed iframe without `allow-same-origin` and enforce the preview CSP. Check access to the site or share separately from permission to edit or export its source.
5. Invisible infrastructure: storage, Postgres and token details only appear in deployment/administration contexts.

## Accessibility

WCAG 2.1 AA as the baseline: key states are conveyed by text as well as colour, keyboard operation, visible focus and semantic controls are supported, and narrow screens do not overflow horizontally.
