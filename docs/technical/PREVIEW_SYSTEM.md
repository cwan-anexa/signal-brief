# Preview System - Hybrid Approach

## Overview

The preview system combines **middleware-based page routing** with **component-level feature flags** to give you maximum flexibility when testing v0.dev components.

### Two Preview Modes

1. **Page-Level Previews** (Middleware Routing)
   - Routes entire pages to `/preview/*` versions
   - Controlled by cookie (`preview-mode=true`)
   - Perfect for complete page redesigns from v0
   - Automatic fallback to production if preview doesn't exist

2. **Component-Level Previews** (Feature Flags)
   - Swaps individual components within a page
   - Controlled by localStorage flags
   - Perfect for testing specific UI elements
   - Works alongside page-level previews

### Benefits

✅ **Flexible** - Choose page OR component level previews
✅ **Safe** - No risk to production code
✅ **Instant toggle** - Switch between versions with one click
✅ **Automatic fallback** - Production served if preview missing
✅ **Offline-first** - No external dependencies
✅ **Type-safe** - Full TypeScript support

---

## Quick Start

### 1. Enable Preview System

Already done! Check `.env.local`:
```bash
NEXT_PUBLIC_ENABLE_PREVIEW=true
```

### 2. Start Dev Server

```bash
pnpm dev
```

### 3. Open Developer Toolbar

Look for the **gear icon** (⚙️) in bottom-left corner.

### 4. Choose Your Approach

**For full page redesigns:**
- Toggle "Preview Mode" ON in toolbar
- Creates preview pages at `src/app/(app)/preview/*`

**For component testing:**
- Use individual component flags
- Works in production OR preview pages

---

## Page-Level Previews (Middleware)

### How It Works

```
┌──────────────────────────────────────────┐
│ Preview Mode ON (cookie set)            │
├──────────────────────────────────────────┤
│ /feed  →  Middleware  →  /preview/feed  │
│                                           │
│ Preview Mode OFF                          │
│ /feed  →  Production /feed                │
└──────────────────────────────────────────┘
```

### Usage

#### Step 1: Create Preview Page

```bash
src/app/(app)/preview/feed/page.tsx
```

```tsx
// Export your v0 page component
export { V0FeedPage as default } from "@/components/preview/FeedPage";
```

#### Step 2: Add to Middleware Routes

Edit `middleware.ts`:

```typescript
const PREVIEW_ROUTES = [
  "/feed",        // Now has preview version
  "/onboarding",  // Add more as needed
];
```

#### Step 3: Enable Preview Mode

**Option A: Toolbar**
- Click gear icon → Toggle "Preview Mode"
- Page reloads, `/feed` now shows preview

**Option B: URL**
```
http://localhost:3000/feed?preview-mode=on
```

**Option C: Console**
```javascript
document.cookie = "preview-mode=true; path=/";
location.reload();
```

#### Step 4: Test & Compare

- **ON:** `/feed` → `src/app/(app)/preview/feed/page.tsx`
- **OFF:** `/feed` → `src/app/(app)/feed/page.tsx`

Same URL, different page!

### Automatic Fallback

If preview page doesn't exist, serves production:

```
Preview Mode: ON
Route: /development
Result: Serves production (no preview exists) ✅
```

---

## Component-Level Previews (Feature Flags)

### How It Works

```tsx
// Production page decides which version to render
<PreviewResolver
  flagKey="preview_feed_content"
  production={ProductionComponent}
  preview={() => import("@/components/preview/Component")}
/>
```

### Usage

#### Step 1: Add Feature Flag

Edit `src/lib/preview/feature-flags.ts`:

```typescript
export const PreviewFlags = {
  // Existing flags...
  YOUR_COMPONENT: "preview_your_component",
} as const;
```

#### Step 2: Save v0 Component

```bash
src/components/preview/YourComponent.tsx
```

#### Step 3: Wire Up in Page

```tsx
import { PreviewResolver } from "@/lib/preview/component-resolver";
import { PreviewFlags } from "@/lib/preview/feature-flags";
import { ProductionComponent } from "./ProductionComponent";

export default function MyPage() {
  return (
    <PreviewResolver
      flagKey={PreviewFlags.YOUR_COMPONENT}
      production={ProductionComponent}
      preview={() => import("@/components/preview/YourComponent")}
    />
  );
}
```

#### Step 4: Enable Flag

**Option A: Toolbar**
- Click gear → Enable component flag

**Option B: URL**
```
?preview=preview_your_component
```

**Option C: Console**
```javascript
localStorage.setItem('preview_flag_preview_your_component', 'true');
location.reload();
```

---

## Hybrid Approach (Mix Both)

You can combine both approaches!

### Example: Preview Page with Component Toggles

```tsx
// src/app/(app)/preview/feed/page.tsx

import { PreviewResolver } from "@/lib/preview/component-resolver";
import { PreviewFlags } from "@/lib/preview/feature-flags";
import { FeedHeader } from "../feed/FeedHeader";
import { V0FeedContent } from "@/components/preview/FeedContent";

export default function PreviewFeedPage() {
  return (
    <div>
      {/* Header: Toggle between prod and preview */}
      <PreviewResolver
        flagKey={PreviewFlags.FEED_HEADER}
        production={FeedHeader}
        preview={() => import("@/components/preview/FeedHeader")}
      />

      {/* Content: Always use v0 version */}
      <V0FeedContent />
    </div>
  );
}
```

**Result:**
- Page-level: Entire `/feed` routes to preview page
- Component-level: Can toggle header within preview page

---

## Developer Toolbar

### Master Toggle (Page-Level)

```
┌──────────────────────────────────┐
│ ✓ Preview Mode                   │
│ Routes to /preview/* pages       │
└──────────────────────────────────┘
```

Enables middleware routing for all pages in `PREVIEW_ROUTES`.

### Component Flags (Component-Level)

```
┌──────────────────────────────────┐
│ Component Flags                  │
│ □ FEED PAGE                      │
│ ☑ FEED CONTENT                   │
│ □ DEVELOPMENT CARD               │
└──────────────────────────────────┘
```

Individual toggles for component-level previews.

### Badge Counter

Shows total active previews:
- Preview Mode ON = +1
- Each enabled component flag = +1

---

## Decision Tree

```
Do you need to test...
│
├─ Complete page redesign from v0?
│  → Use Page-Level Preview
│  → Create page in src/app/(app)/preview/
│  → Add route to middleware
│  → Toggle "Preview Mode"
│
├─ Single component or UI element?
│  → Use Component-Level Preview
│  → Save to src/components/preview/
│  → Use PreviewResolver
│  → Toggle component flag
│
└─ Mix of both?
   → Use Hybrid Approach
   → Preview page + component toggles
```

---

## File Locations

```
Project Root/
├── middleware.ts                    # Routing logic
├── src/
│   ├── lib/preview/
│   │   ├── feature-flags.ts        # Flag definitions
│   │   ├── component-resolver.tsx  # PreviewResolver
│   │   └── README.md               # Detailed docs
│   │
│   ├── components/preview/
│   │   ├── PreviewToolbar.tsx     # Developer UI
│   │   └── [v0-components]/       # Your v0 exports
│   │
│   └── app/(app)/preview/
│       ├── layout.tsx              # Preview banner
│       └── [pages]/                # Full page previews
│
└── docs/technical/
    └── PREVIEW_SYSTEM.md           # This file
```

---

## Migration to Production

### Page-Level Preview → Production

```bash
# 1. Verify it works
pnpm tsc --noEmit
pnpm build

# 2. Move page to production location
mv src/app/(app)/preview/feed/page.tsx src/app/(app)/feed/page.tsx

# 3. Remove from middleware routes
# Edit middleware.ts - remove "/feed" from PREVIEW_ROUTES

# 4. Commit
git add -A
git commit -m "Migrate feed page from preview to production"
```

### Component-Level Preview → Production

```bash
# 1. Move component
mv src/components/preview/FeedContent.tsx src/app/(app)/feed/FeedContent.tsx

# 2. Remove PreviewResolver wrapper
# Edit page - replace <PreviewResolver> with direct component

# 3. Remove flag (optional)
# Edit feature-flags.ts - remove or comment out flag

# 4. Commit
git add -A
git commit -m "Migrate FeedContent from preview to production"
```

---

## Testing

### Run Preview System Tests

```bash
# All preview tests
pnpm test src/lib/preview src/__tests__/middleware

# Feature flags only
pnpm test src/lib/preview/__tests__/feature-flags.test.ts

# Middleware only
pnpm test src/__tests__/middleware.test.ts
```

### Manual Testing Checklist

- [ ] Type check passes (`pnpm tsc --noEmit`)
- [ ] Build succeeds (`pnpm build`)
- [ ] Toolbar appears in development
- [ ] Preview mode toggle works (page reload)
- [ ] Component flags toggle without reload
- [ ] Production pages work with preview OFF
- [ ] Preview pages show with preview ON
- [ ] Fallback works (access route not in PREVIEW_ROUTES)
- [ ] Banner shows on preview pages

---

## Troubleshooting

### Toolbar Not Showing?

✅ Check `NEXT_PUBLIC_ENABLE_PREVIEW=true` in `.env.local`
✅ Restart dev server
✅ Only visible in development (never production)
✅ Look in bottom-left corner

### Preview Mode Not Routing?

✅ Check cookie is set: `document.cookie` should contain `preview-mode=true`
✅ Route must be in `PREVIEW_ROUTES` array in `middleware.ts`
✅ Preview page must exist at `src/app/(app)/preview/[route]/page.tsx`
✅ Check middleware console logs

### Component Flag Not Working?

✅ Check localStorage: `localStorage.getItem('preview_flag_your_flag')`
✅ Flag must be defined in `PreviewFlags` enum
✅ Component must use `PreviewResolver` or `usePreviewFlag` hook
✅ Preview component must exist

### Build Failing?

✅ Run `pnpm tsc --noEmit` to find type errors
✅ Check preview components have correct imports
✅ Verify `middleware.ts` is at project root (not in `src/`)
✅ Check Next.js version supports middleware

---

## Examples

### Example 1: Full Page from v0

```bash
# 1. Create preview page
mkdir -p src/app/\(app\)/preview/feed
echo 'export { V0Feed as default } from "@/components/preview/FeedPage";' > src/app/\(app\)/preview/feed/page.tsx

# 2. Save v0 component
# Paste v0 code into src/components/preview/FeedPage.tsx

# 3. Add to middleware
# Edit middleware.ts: PREVIEW_ROUTES = ["/feed"]

# 4. Enable
# Toolbar → Preview Mode ON

# 5. Visit /feed (shows preview)
```

### Example 2: Component Within Production Page

```tsx
// src/app/(app)/development/[id]/page.tsx

import { PreviewResolver } from "@/lib/preview/component-resolver";
import { PreviewFlags } from "@/lib/preview/feature-flags";
import { DevelopmentCard } from "./DevelopmentCard";

export default async function DevelopmentPage({ params }: Props) {
  const data = await fetchData(params.id);

  return (
    <div>
      <PreviewResolver
        flagKey={PreviewFlags.DEVELOPMENT_CARD}
        production={DevelopmentCard}
        preview={() => import("@/components/preview/DevelopmentCard")}
        props={{ data }}
      />
    </div>
  );
}
```

---

## Best Practices

1. **Choose the right level**
   - Full page redesign → Page-level
   - Component tweaks → Component-level
   - Major refactor → Hybrid

2. **Keep preview isolated**
   - Never import preview code in production
   - Use dynamic imports in PreviewResolver

3. **Document your previews**
   - Add comments explaining what changed
   - Note dependencies and breaking changes

4. **Test thoroughly**
   - Toggle on/off multiple times
   - Test edge cases and error states
   - Verify production still works

5. **Clean up after migration**
   - Delete preview files
   - Remove flags from enum
   - Update middleware routes

---

## Advanced Topics

### Sharing Previews with Team

**Page-level:**
1. Ensure everyone has `NEXT_PUBLIC_ENABLE_PREVIEW=true`
2. Share URL: "Visit /feed with preview mode ON"
3. They toggle preview mode in toolbar

**Component-level:**
```
Share URL with flag:
http://localhost:3000/feed?preview=preview_feed_content
```

### CI/CD Integration

Preview system is development-only:
```typescript
// Middleware automatically skips in production
if (process.env.NODE_ENV !== "development") {
  return NextResponse.next();
}
```

No special CI configuration needed!

### Performance

- Preview components use lazy loading (`React.lazy`)
- Only loaded when flag is enabled
- Zero production bundle impact
- Middleware has minimal overhead

---

## Learn More

- **Detailed Docs:** `src/lib/preview/README.md`
- **Type Definitions:** `src/lib/preview/feature-flags.ts`
- **Middleware Code:** `middleware.ts`
- **Example Components:** `src/components/preview/ExampleComponent.tsx`

---

## Support

If you encounter issues:
1. Check this guide
2. Read `src/lib/preview/README.md`
3. Check browser console for errors
4. Verify file paths and imports
5. Run tests to identify issues

---

**Ready to start?** Choose page-level or component-level and follow the steps above! 🚀
