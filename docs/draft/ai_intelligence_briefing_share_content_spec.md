# Share Content Spec (MVP)

## Purpose
Enable professional users to quickly share intelligence from a Brief/StoryCard with teammates, clients, or stakeholders **without** implementing full multi-user workspaces/invites in the MVP.

This spec defines:
- **What can be shared**
- **How it’s shared** (copy blocks + snapshot links)
- **Exactly what content appears**
- **Privacy/safety controls**
- **Minimal data/API requirements**

---

## Summary of decisions (MVP)
1. **Deprioritize workspace invites** (no multi-user membership/permissions in MVP).
2. Ship **two share mechanisms**:
   - **Copy-to-clipboard share blocks** (email/Slack/social friendly)
   - **Unlisted snapshot share links** that display the **exact same stored content** (no regeneration).
3. Share links are **immutable snapshots**, not “always-latest”.
4. Shared views default to **non-personalized** (no user/company context unless explicitly allowed later).
5. **No LLM calls for sharing** in MVP; all share content is derived from stored Brief/StoryCard fields.

---

## Share objects
### 1) Digest Share (entire brief)
Shares a specific digest run for a tracker (e.g., “Jan 23, 2026 – Competitor Watch”).

### 2) StoryCard Share (single story)
Shares one consolidated story card from within a digest.

---

## Share entry points (UX)
From:
- Feed (Digest): `Share` button
- Story detail page: `Share` button

Share modal provides:
1) **Copy summary** (default)
2) **Copy bullets**
3) **Copy markdown**
4) **Create share link** (unlisted snapshot)

---

## Share link behavior (Snapshot links)
### Rules
- Share link renders **stored content** from a specific `digest_id` (and optional `story_id`).
- **Never triggers LLM regeneration**.
- Content must match the original digest/story as generated at that run.

### Visibility
- Links are **unlisted** (unguessable token) but accessible to anyone with the link.
- Links can be configured to **expire** and can be **revoked** by the creator.

### What the share page shows
- Headline/title
- Summary/bullets
- “Why it matters”
- Sources list (clickable)
- Timestamp: “Generated on …”
- Optional: “This is an unlisted snapshot.”

### What the share page must NOT show (MVP)
- User name
- Company name
- Tracker description (optional; default OFF)
- Personalized “why it matters to you” variants
- Internal notes or private labels

---

## Copy-to-clipboard share blocks
All copy variants must:
- Be generated deterministically from stored fields (no LLM).
- Include **sources**.
- Fit typical email/Slack usage.

### A) Copy (Short paragraph)
**Use case:** quick email or social post.

**Template**
- `Headline` — 1 sentence summary.
- `Why it matters:` 1 sentence.
- `Sources:` comma-separated publishers + URLs (or just publishers for short mode; URLs optional but recommended for email).

**Constraints**
- 300–600 characters target (soft)
- Max 2 source URLs inline; if more sources exist, include “(+N more)” and rely on share link.

### B) Copy (Bullets)
**Use case:** meeting prep, Slack update.

**Template**
- `**Headline**`
- `• Bullet 1`
- `• Bullet 2`
- `• Bullet 3` (optional)
- `Why it matters:` 1–2 lines
- `Sources:` Publisher1, Publisher2, Publisher3 (+N)

**Constraints**
- 3–5 bullets max
- 900 characters target (soft)

### C) Copy (Markdown)
**Use case:** Slack/Notion.

**Template**
```markdown
**Headline**
- Bullet 1
- Bullet 2
- Bullet 3
**Why it matters:** …
**Sources:** [Publisher A](url), [Publisher B](url), [Publisher C](url)
```

**Constraints**
- Include up to 5 sources as markdown links.
- If >5, include top 5 then “(+N more)”.

---

## Content selection rules
### Source ranking (for copy blocks)
When there are many sources, choose the top sources by:
1) Authority/reputation (configurable allowlist later)
2) Diversity (avoid duplicates from same syndication)
3) Recency (if available)

### Headlines
- Prefer StoryCard headline; fallback to first source title.
- No sensational rewriting in MVP (keep generated headline as-is).

### Bullets
- Use stored `summary_bullets[]` as generated.
- Enforce maximum bullets per format (3–5).

### “Why it matters”
- Use stored `why_it_matters` (generic).
- Do not include personalized versions in shared content.

---

## Share link lifecycle & controls
### Creation
- Users can create share links for:
  - a digest
  - a story card
- Links should default to:
  - **Expires:** 30 days (configurable)
  - **Revocable:** yes
  - **View-only:** yes

### Revocation
- “Revoke link” removes public access immediately.

### Expiration
- Expired links show a friendly message and optionally a request CTA (“Ask sender for a new link”).

### Abuse controls
- Rate limit `/share/:share_id` page views (per IP).
- Optional CAPTCHA only if traffic pattern suggests abuse (not default).

---

## Data model (minimal)
### Table: `shares`
- `id` (uuid)
- `share_id` (random url-safe token, unique)
- `type` (`digest` | `story`)
- `digest_id`
- `story_id` (nullable)
- `created_by_user_id` (nullable if anon sharing is ever allowed; MVP: logged-in only recommended)
- `created_at`
- `expires_at`
- `revoked_at` (nullable)
- `view_count` (optional; or track in analytics)

**Note:** This is not “complex caching.” It’s a pointer to content already stored in `digests`.

---

## API endpoints (suggested)
- `POST /api/share`
  - Body: `{ type, digest_id, story_id?, expires_in_days? }`
  - Returns: `{ share_url, share_id, expires_at }`

- `GET /share/:share_id`
  - Public, renders snapshot from stored digest/story JSON.

- `POST /api/share/:share_id/revoke`
  - Auth required; only creator can revoke.

---

## Permissions & eligibility (MVP)
- Creating share links: **logged-in users only** (recommended).
- Anonymous “try it” users:
  - Allowed: copy blocks
  - Not allowed: share links (optional; can allow later if you’re comfortable with public exposure)

---

## Analytics (MVP)
Track:
- `share_modal_opened`
- `share_copy_clicked` (variant: short/bullets/markdown)
- `share_link_created`
- `share_link_viewed`
- `share_link_revoked`
- Downstream conversion: `share_link_viewed → signup` (if share page includes CTA)

---

## Edge cases
- StoryCard removed/updated after creation: share link remains bound to original snapshot.
- Source URLs dead/paywalled: still display publisher names and any available URLs.
- Expired share: show “expired” state.
- Revoked share: show “no longer available” state.

---

## Out of scope for MVP (future)
- “Always-latest” share links
- Workspace-based access controls
- Share pages with interactive chat
- Personalized share variants per recipient
- Slack “post to channel” integration
