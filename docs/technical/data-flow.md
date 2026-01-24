# Data Flow Documentation

## Overview

This document traces the complete data flow from user preferences storage through digest generation to UI rendering.

## Data Flow Diagram

```
localStorage ("prefs" key)
  ↓
  { v1: DigestRequest }
  ↓
  preferences object (DigestRequest type)
  ↓
  generateMockDigest(preferences.topics)
  ↓
  digest object (Digest type)
  ↓
  Feed UI Components
  ├── DigestHeader (digest metadata)
  └── StoryCard[] (story list)
  ↓
  Story Detail UI
  └── StoryDetailContent (single story)
  ↓
  Story Chat UI
  └── StoryChatContent (Q&A interface)
```

## Participating Files

### Preferences Storage & Management

- **`src/app/(app)/onboarding/page.tsx`** - Client component that writes preferences to localStorage as `{ v1: DigestRequest }` after form validation
- **`src/app/(app)/feed/FeedContent.tsx`** - Client component that reads preferences from localStorage on mount, extracts `prefs.v1`, passes to DigestView
- **`src/app/(app)/story/[id]/StoryDetailContent.tsx`** - Client component that reads preferences from localStorage, generates digest, finds story by ID
- **`src/app/(app)/story/[id]/chat/StoryChatContent.tsx`** - Client component that reads preferences from localStorage, generates digest, finds story by ID for chat context

### Digest Generation

- **`src/lib/mockDigest.ts`** - Contains `generateMockDigest()` function that creates deterministic digest from topics, and `findStoryById()` helper
- **`src/contracts/news.ts`** - Defines Zod schemas (DigestRequestSchema, DigestSchema, StoryCardSchema) and TypeScript types

### UI Components

- **`src/app/(app)/feed/page.tsx`** - Server component wrapper for feed page
- **`src/app/(app)/feed/DigestView.tsx`** - Server component that receives preferences, calls `generateMockDigest()`, renders DigestHeader and StoryCard grid
- **`src/components/DigestHeader.tsx`** - Server component that displays digest metadata (title, date, topics, summary)
- **`src/components/StoryCard.tsx`** - Server component that renders individual story card with link to detail page
- **`src/app/(app)/story/[id]/page.tsx`** - Server component wrapper for story detail page
- **`src/app/(app)/story/[id]/chat/page.tsx`** - Server component wrapper for story chat page

## Client-Only Boundaries

The following components are marked with `"use client"` because they use browser APIs or React hooks:

1. **`src/app/(app)/onboarding/page.tsx`** - Uses `useState`, `useRouter`, `localStorage.setItem()`
2. **`src/app/(app)/feed/FeedContent.tsx`** - Uses `useState`, `useEffect`, `localStorage.getItem()`
3. **`src/app/(app)/story/[id]/StoryDetailContent.tsx`** - Uses `useState`, `useEffect`, `localStorage.getItem()`
4. **`src/app/(app)/story/[id]/chat/StoryChatContent.tsx`** - Uses `useState`, `useEffect`, `useRef`, `localStorage.getItem()`

All other components are Server Components by default (no `"use client"` directive).

## Mock Touchpoints

These are the exact locations where mock data is created or assumed:

### Mock Data Generation

- **`src/lib/mockDigest.ts:45`** - `generateMockDigest()` function creates deterministic mock digest with:
  - Deterministic story IDs based on topic hash (`generateStoryId()`)
  - Deterministic digest ID based on topics (`generateDigestId()`)
  - Mock story content (titles, summaries, sources, images)
  - Deterministic story counts (2-4 per topic based on hash)

### Mock Data Consumption

- **`src/app/(app)/feed/DigestView.tsx:11`** - Calls `generateMockDigest(preferences.topics)` to create digest for feed display
- **`src/app/(app)/story/[id]/StoryDetailContent.tsx:38`** - Calls `generateMockDigest(preferences.topics)` then `findStoryById(digest, storyId)` to find story
- **`src/app/(app)/story/[id]/chat/StoryChatContent.tsx:56`** - Calls `generateMockDigest(preferences.topics)` then `findStoryById(digest, storyId)` to find story for chat context

### Deterministic ID Strategy

The mock system uses deterministic ID generation to ensure:
- Same preferences → same story IDs (enables deep linking)
- Story IDs are stable across page refreshes
- Story lookup works without server state

**Implementation:**
- `src/lib/mockDigest.ts:19` - `generateStoryId()` creates IDs like `story-{topicHash}-{topicIndex}-{storyIndex}`
- `src/lib/mockDigest.ts:28` - `generateDigestId()` creates IDs like `digest-{topicsHash}`
- Both use `simpleHash()` function (lines 6-14) for consistent hashing

## Key Concepts

### localStorage Versioning

Preferences are stored with versioning: `{ v1: DigestRequest }`. This allows:
- Future schema migrations (v2, v3, etc.)
- Backward compatibility checks
- Clear version boundaries

**Storage format:**
```json
{
  "v1": {
    "topics": [
      { "topic": "AI", "locale": "en-US", "timeframe": "24h" }
    ]
  }
}
```

### React Data Flow

- **Props**: Data flows down from parent to child (e.g., `preferences` → `DigestView` → `StoryCard`)
- **State**: Client components use `useState` for local UI state (loading, errors, form inputs)
- **Effects**: Client components use `useEffect` to read from localStorage on mount
- **Server Components**: Default in Next.js App Router, no client JavaScript unless needed

### Deterministic ID Generation

Story IDs are generated deterministically from topic configuration:
- Same topics → same story IDs
- Enables deep linking without server state
- Story lookup works by regenerating digest and finding story by ID
