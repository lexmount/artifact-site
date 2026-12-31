# Roadmap

The goal is to make a published page or document easy to review, revise and find again.
The [README](README.md) describes the current workflow on `main`. Check the
[changelog](CHANGELOG.md) for changes since your release.

**Next**, **Then** and **Later** describe priorities. Release dates remain open. The ideas
[under discussion](#under-discussion) have no assigned release or implementation order.
Please [share a use case](https://github.com/lexmount/artifact-site/discussions) if one
of these would change how you use the project.

## Available on main

| Task | What works today |
| --- | --- |
| Publish a report | Upload finished HTML, a static folder, an archive, a PDF or an Office file. Folder homepages open automatically when recognized. Office previews require Gotenberg. |
| Review a draft | Use a version-pinned link for a separate discussion. Readers with permission can mark text, images or PDF regions, reply, attach screenshots and mention people. The inbox tracks replies and mentions. |
| Revise the same site | Use the [CLI](cli/README.md#revise-an-artifact-from-feedback) or [MCP](docs/MCP.md) to read feedback, inspect its original version and update the latest version. The MCP tool `artifact_site_comment_result` can link a result version to a thread without resolving it. |
| Keep a reference copy | Mark a snapshot as [official](docs/OFFICIAL-VERSIONS.md) while newer drafts continue. Pinned links stay pinned. |
| Find and open work | Search indexed text within your permissions. Compatible remote clients can display optional [MCP Apps previews](docs/MCP.md#inline-previews). |
| Operate a deployment | Use PostgreSQL and local or S3-compatible storage. AWS deployments can use [IAM for S3 and RDS](SELFHOST.md#run-on-aws-with-iam-identities). |

## Next

### Notifications and webhooks

Extend in-app notifications with opt-in email digests for thread activity and new
versions. A site owner could then configure a webhook for comments, resolutions,
published versions or changes to the official version. Delivery needs retries and
a visible history so owners can tell whether a receiver processed an event.

### Server-side search on the home page

Bring the content search available to agents to the home and Explore search boxes.
A query should find a phrase inside an accessible report even when the title omits
that phrase. Keep the same visibility rules as the search API.

### Link previews and thumbnails

Site cards already show static previews. Add a preview image to eligible shared links
and cache thumbnails for site cards.
Generate images after publication, with a text fallback when rendering is unavailable.
A private report must not expose a screenshot to someone who cannot open it.

### Compare two versions

Let a reviewer open two versions side by side from history or from a thread's linked
result. Synchronize the two previews where possible and highlight changes to extracted
text. A reviewer should be able to check a correction without losing the original quote.

### GitHub and Google sign-in

Self-hosted deployments can already connect an OIDC provider. Explore optional,
provider-specific setup and sign-in buttons alongside the existing OIDC configuration.
Keep existing accounts and ownership intact.

## Then

### Feedback for agents, in one call

Today an agent lists discussions and reads the relevant threads individually.
Explore a request for unresolved feedback that includes anchors, quotes, replies and
source versions. Let an editor associate an update with the threads it addresses
while keeping each discussion's permissions and resolution state independent.

### Tags and a team showcase

Allow publishers to tag a site and filter by tag. A team could curate a page of
official versions and choose its audience without publishing every draft.

### Analytics for owners

Explore breakdowns by version, share link and day. Distinguish unique readers from
opens, account for retention settings and document which data each view needs.

### Embedding

Offer an embed snippet and oEmbed discovery for a site. The embedded viewer would
still check access and keep uploaded content in the preview sandbox.

## Under discussion

These proposals need feedback from publishers, reviewers and operators before scheduling.

| Question | What a useful first step would preserve |
| --- | --- |
| Can large folders and archives upload faster? | Evaluate direct uploads to object storage, configurable object prefixes and browser-side ZIP processing. Keep the existing upload path available, support cancellation and clean up incomplete uploads. |
| Can a reviewer take a rendered copy offline? | Explore optional PDF export for HTML reports and slides. Keep original downloads and source export permissions distinct. |
| Which discussions should follow a revision? | Let reviewers revisit unresolved feedback alongside the new version. Retain the original anchor, author and share boundary. |
| Should agents be able to reply in a thread? | Make authorship clear, require the appropriate permission and prevent duplicate replies on retry. Linking a result, replying and resolving are separate actions. |

## Later

### Semantic search (hybrid, optional)

Combine today's lexical search with an optional embedding index for current versions.
For example, a query for “budget overrun” could also find a report titled “quota
alerts”. Evaluate retrieval quality, indexing costs and optional summaries. Keep
full-text search usable without a model endpoint.

### A small runtime for artifacts — decision pending

The current platform serves finished files. Consider whether a site-scoped key–value
store or form submissions would justify the additional operational and permission
model. Any such capability would need explicit opt-in, isolation and a deletion policy.

### A separate content origin

Explore a separate origin for hosted content that shares no cookies with the platform.
Keep the existing iframe sandbox and preview policy in place. Treat this as a prerequisite
for a deployment that accepts untrusted publishers on the public internet.
See the [security model](SECURITY.md).

### Extraction as a worker

Consider moving post-publication text extraction and thumbnail generation into workers
for larger deployments. Define how workers claim work and how readers access a version
while indexing is pending. Keep the single-host setup simple.

### Notification inbox pagination

The inbox already supports cursor-based loading. Test long histories, filter changes,
retries and new arrivals without shifting the reader's position.

## Done

See the [release history](CHANGELOG.md) for shipped changes and migration notes.
