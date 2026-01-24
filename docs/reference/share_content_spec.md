# Share Content Specification: AI Intelligence Briefing (MVP)

**Date:** January 23, 2026
**Purpose:** Technical specification for sharing functionality

---

## Overview

Enable users to quickly share intelligence from a Brief/StoryCard with teammates, clients, or stakeholders **without** implementing full multi-user workspaces/invites in the MVP.

---

## Summary of Decisions

1. **Deprioritize workspace invites** - No multi-user membership/permissions in MVP
2. **Two share mechanisms:**
   - Copy-to-clipboard share blocks (email/Slack/social friendly)
   - Unlisted snapshot share links (immutable view)
3. **Share links are immutable snapshots** - Not "always-latest"
4. **Non-personalized by default** - No user/company context in shared views
5. **No LLM calls for sharing** - All content derived from stored fields

---

## Share Objects

### Digest Share
Shares a specific digest run for a tracker (e.g., "Jan 23, 2026 - Competitor Watch")

**Fields Included:**
- Digest title
- Generated timestamp
- All StoryCards
- Sources

### StoryCard Share
Shares one consolidated story card from within a digest

**Fields Included:**
- Headline
- Summary bullets
- Why it matters
- Suggested next step
- Sources list

---

## Copy-to-Clipboard Formats

### Format A: Short Paragraph

**Use Case:** Quick email or social post

**Template:**
```
{headline} — {one_sentence_summary}. Why it matters: {why_it_matters_short}. Sources: {publisher1}, {publisher2}.
```

**Constraints:**
- 300-600 characters (soft target)
- Max 2 source URLs inline
- If more sources, include "(+N more)"

**Example:**
```
Acme Corp Launches New Product Line — First competitor to offer integrated solution in Vancouver market. Why it matters: Could impact your pricing strategy. Sources: TechCrunch, Business Insider (+2 more).
```

---

### Format B: Bullets

**Use Case:** Meeting prep, Slack update

**Template:**
```
**{headline}**

• {bullet_1}
• {bullet_2}
• {bullet_3}

Why it matters: {why_it_matters}

Sources: {publisher1}, {publisher2}, {publisher3} (+N more)
```

**Constraints:**
- 3-5 bullets max
- 900 characters (soft target)

**Example:**
```
**Acme Corp Launches New Product Line**

• Acme announced new integrated dental imaging system at $15K price point
• System combines 3D scanning with AI-powered analysis
• Targeting small to mid-size dental practices in North America

Why it matters: This positions them as a direct competitor in your market segment.

Sources: TechCrunch, Business Insider, Vancouver Sun
```

---

### Format C: Markdown

**Use Case:** Slack, Notion

**Template:**
```markdown
**{headline}**

- {bullet_1}
- {bullet_2}
- {bullet_3}

**Why it matters:** {why_it_matters}

**Sources:** [{publisher1}]({url1}), [{publisher2}]({url2}), [{publisher3}]({url3})
```

**Constraints:**
- Include up to 5 sources as markdown links
- If >5, include top 5 then "(+N more)"

---

## Snapshot Share Links

### Link Format
```
https://{domain}/share/{token}
```

**Token Requirements:**
- 21+ characters
- URL-safe (nanoid recommended)
- Unguessable (cryptographically random)

### Link Behavior

| Aspect | Specification |
|--------|---------------|
| Content | Renders stored content from `digest_id` |
| Regeneration | **Never** triggers LLM regeneration |
| Updates | Content frozen at creation time |
| Visibility | Unlisted (accessible to anyone with link) |
| Expiration | 30 days (configurable) |
| Revocation | Creator can revoke anytime |

### Share Page Content

**Shows:**
- Headline/title
- Summary/bullets
- Why it matters
- Sources list (clickable)
- Timestamp: "Generated on ..."
- Note: "This is an unlisted snapshot"

**Does NOT Show:**
- User name
- Company name
- Tracker description
- Personalized content
- Private labels/notes

---

## Data Model

### Table: `shares`

```sql
CREATE TABLE shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_token TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('digest', 'story')),
  digest_id UUID REFERENCES digests(id) ON DELETE CASCADE,
  story_id TEXT, -- nullable, for single story shares
  created_by UUID REFERENCES auth.users(id),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_shares_token ON shares(share_token);
CREATE INDEX idx_shares_created_by ON shares(created_by);
```

---

## API Endpoints

### Create Share Link

**Endpoint:** `POST /api/share`

**Request:**
```json
{
  "type": "digest",
  "digest_id": "uuid",
  "story_id": "optional-story-id",
  "expires_in_days": 30
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "share_url": "https://app.com/share/abc123...",
    "share_token": "abc123...",
    "expires_at": "2026-02-22T00:00:00Z"
  },
  "requestId": "req_..."
}
```

**Authorization:** Logged-in users only

---

### View Share Page

**Endpoint:** `GET /share/{token}`

**Response:** Server-rendered HTML page

**States:**
- Valid: Render content
- Expired: Show expired message
- Revoked: Show unavailable message
- Not found: 404

---

### Revoke Share Link

**Endpoint:** `POST /api/share/{token}/revoke`

**Request:** Empty body

**Response:**
```json
{
  "success": true,
  "data": {
    "revoked": true
  },
  "requestId": "req_..."
}
```

**Authorization:** Only creator can revoke

---

## Content Selection Rules

### Source Ranking
When there are many sources, choose top sources by:
1. Authority/reputation (configurable allowlist)
2. Diversity (avoid duplicates from same syndication)
3. Recency (if available)

### Headlines
- Use StoryCard headline
- No sensational rewriting
- Keep as generated

### Bullets
- Use stored `summary_bullets[]`
- Enforce maximum per format (3-5)

### Why It Matters
- Use stored `why_it_matters`
- Generic version only (no personalization)

---

## Share Link Lifecycle

### Creation
- Default expiry: 30 days
- Revocable: yes
- View-only: yes

### Access Check Flow
```
1. Parse token from URL
2. Look up share record
3. Check revoked_at is NULL
4. Check expires_at > now()
5. Increment view_count
6. Return content
```

### Expiration Handling
- Expired links show friendly message
- Include CTA: "Ask sender for new link"
- Include CTA: "Create your own tracker"

### Revocation
- Immediate effect
- Show "no longer available" message

---

## Permissions Matrix

| Action | Anonymous | Logged-in Free | Logged-in Pro |
|--------|-----------|----------------|---------------|
| Copy blocks | Yes | Yes | Yes |
| Create share link | No | Yes | Yes |
| View share page | Yes | Yes | Yes |
| Revoke own link | - | Yes | Yes |

---

## Abuse Controls

### Rate Limiting
- Share page views: 60/minute per IP
- Share creation: 10/hour per user
- CAPTCHA: Only if abuse detected (not default)

### Content Controls
- No user-generated content in share
- All content from stored, validated fields
- No injection vectors

---

## Analytics Events

| Event | Properties |
|-------|------------|
| `share_modal_opened` | `type` (digest/story) |
| `share_copy_clicked` | `format` (short/bullets/markdown) |
| `share_link_created` | `type`, `digest_id` |
| `share_link_viewed` | `share_token`, `referrer` |
| `share_link_revoked` | `share_token` |

### Conversion Tracking
Track: `share_link_viewed` -> `signup`

---

## Edge Cases

| Scenario | Handling |
|----------|----------|
| StoryCard removed after share | Share remains bound to original snapshot |
| Source URLs dead/paywalled | Display publisher names anyway |
| Expired share | Show expired state |
| Revoked share | Show unavailable state |
| High traffic on share | Rate limit views |

---

## Out of Scope (Future)

- "Always-latest" share links
- Workspace-based access controls
- Share pages with interactive chat
- Personalized share variants per recipient
- Slack "post to channel" integration
- Share analytics for creators
