# Preview System Documentation

## Overview

The preview system allows you to safely test v0.dev components without overwriting production code. It uses localStorage-based feature flags for instant toggling during development.

## Quick Start

1. **Enable preview mode** in `.env.local`:
   ```bash
   NEXT_PUBLIC_ENABLE_PREVIEW=true
   ```

2. **Start dev server**:
   ```bash
   pnpm dev
   ```

3. **Open developer toolbar** (gear icon, bottom-left corner)

4. **Toggle flags** to switch between preview and production components

## File Structure

```
src/
├── lib/preview/
│   ├── feature-flags.ts          # Feature flag logic
│   ├── component-resolver.tsx    # Dynamic component loading
│   └── README.md                 # This file
│
└── components/preview/
    ├── PreviewToolbar.tsx        # Developer controls UI
    └── [your-v0-components]/     # Place v0 exports here
```

## Usage Patterns

### Pattern 1: Component-Level Preview (Recommended)

Use `PreviewResolver` to toggle individual components:

```tsx
// src/app/(app)/feed/page.tsx
import { PreviewResolver } from "@/lib/preview/component-resolver";
import { PreviewFlags } from "@/lib/preview/feature-flags";
import { FeedContent } from "./FeedContent";

export default function FeedPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <PreviewResolver
        flagKey={PreviewFlags.FEED_CONTENT}
        production={FeedContent}
        preview={() => import("@/components/preview/FeedContent")}
      />
    </div>
  );
}
```

**Steps:**
1. Export component from v0.dev
2. Place in `src/components/preview/FeedContent.tsx`
3. Add flag to `PreviewFlags` enum
4. Wrap production component with `PreviewResolver`
5. Toggle flag in dev toolbar

### Pattern 2: HOC Pattern (Alternative)

Use `withPreview` for a more functional approach:

```tsx
// src/app/(app)/feed/page.tsx
import { withPreview } from "@/lib/preview/component-resolver";
import { PreviewFlags } from "@/lib/preview/feature-flags";
import { FeedContent } from "./FeedContent";

const FeedContentWithPreview = withPreview(
  PreviewFlags.FEED_CONTENT,
  FeedContent,
  () => import("@/components/preview/FeedContent")
);

export default function FeedPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <FeedContentWithPreview />
    </div>
  );
}
```

### Pattern 3: Full Page Preview

For testing complete page redesigns, create a separate preview route:

```tsx
// src/app/(app)/preview-feed/page.tsx
import { PreviewFeedPage } from "@/components/preview/FeedPage";

export default PreviewFeedPage;
```

Access via: `http://localhost:3000/preview-feed`

## Adding New Preview Components

1. **Export from v0.dev**
   - Get your component code
   - Ensure it's a valid React component

2. **Add to preview directory**
   ```bash
   src/components/preview/YourComponent.tsx
   ```

3. **Add feature flag**
   ```typescript
   // src/lib/preview/feature-flags.ts
   export const PreviewFlags = {
     // ... existing flags
     YOUR_COMPONENT: "preview_your_component",
   } as const;
   ```

4. **Wire up in parent component**
   ```tsx
   <PreviewResolver
     flagKey={PreviewFlags.YOUR_COMPONENT}
     production={ProductionComponent}
     preview={() => import("@/components/preview/YourComponent")}
   />
   ```

5. **Enable flag**
   - **Option A:** Dev toolbar (gear icon) → Toggle flag
   - **Option B:** URL param: `?preview=preview_your_component`
   - **Option C:** Browser console: `localStorage.setItem('preview_flag_preview_your_component', 'true')`

## Developer Toolbar

Located at bottom-left corner (gear icon) when `NEXT_PUBLIC_ENABLE_PREVIEW=true`.

**Features:**
- Toggle individual feature flags
- View all available flags
- Reset all flags
- Badge shows count of enabled flags
- Changes persist in localStorage

**Tips:**
- Use URL params for quick testing: `?preview=flag_name`
- Flags persist across page refreshes
- Yellow "PREVIEW" badge shows when component is in preview mode
- Cross-tab sync (changes reflect in other tabs)

## Migration to Production

Once you've tested and approved a preview component:

1. **Verify it works**
   - No console errors
   - Types compile: `pnpm tsc --noEmit`
   - Responsive design works
   - All features functional

2. **Backup old code (optional)**
   ```bash
   cp src/app/(app)/feed/FeedContent.tsx src/app/(app)/feed/FeedContent.backup.tsx
   ```

3. **Replace production component**
   ```bash
   mv src/components/preview/FeedContent.tsx src/app/(app)/feed/FeedContent.tsx
   ```

4. **Remove PreviewResolver wrapper**
   ```tsx
   // Before
   <PreviewResolver
     flagKey={PreviewFlags.FEED_CONTENT}
     production={FeedContent}
     preview={() => import("@/components/preview/FeedContent")}
   />

   // After
   <FeedContent />
   ```

5. **Clean up**
   - Delete backup file if no longer needed
   - Remove or comment out flag from `PreviewFlags` enum
   - Commit changes

6. **Verify**
   ```bash
   pnpm tsc --noEmit  # Type check
   pnpm build         # Production build
   ```

## Technical Details

### How It Works

1. **Environment Check**: `NEXT_PUBLIC_ENABLE_PREVIEW` controls global enable/disable
2. **Flag Storage**: Individual flags stored in localStorage with `preview_flag_` prefix
3. **Dynamic Import**: Preview components lazy-loaded only when flag enabled
4. **Zero Production Impact**: All preview code tree-shaken in production builds

### Flag Resolution Priority

1. URL params (`?preview=flag_name`) - highest priority, auto-enables in localStorage
2. localStorage (`preview_flag_flag_name`)
3. Default: disabled

### SSR Safety

All preview logic is client-side only:
- `"use client"` directives on all preview files
- Graceful degradation if window/localStorage unavailable
- No server-side rendering of preview components

### Performance

- Preview components use `React.lazy()` for code splitting
- Only loaded when flag is enabled
- No bundle impact when disabled
- Suspense boundaries prevent layout shift

## Examples

### Example 1: Testing v0 Feed Component

```bash
# 1. Enable preview
echo "NEXT_PUBLIC_ENABLE_PREVIEW=true" >> .env.local

# 2. Start dev server
pnpm dev

# 3. Export from v0 and place here:
# src/components/preview/FeedContent.tsx

# 4. Open http://localhost:3000/feed?preview=preview_feed_content

# 5. Compare with production by toggling flag in toolbar
```

### Example 2: A/B Testing Two Designs

```tsx
// Test two different designs side-by-side
export default function FeedPage() {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <h2>Production</h2>
        <FeedContent />
      </div>
      <div>
        <h2>Preview</h2>
        <PreviewFeedContent />
      </div>
    </div>
  );
}
```

## Troubleshooting

### Preview not showing?
- ✅ Check `NEXT_PUBLIC_ENABLE_PREVIEW=true` in `.env.local`
- ✅ Restart dev server after changing `.env.local`
- ✅ Check browser console for errors
- ✅ Verify flag is enabled in toolbar

### Toolbar not visible?
- ✅ Only visible when `NEXT_PUBLIC_ENABLE_PREVIEW=true`
- ✅ Only visible in development (never in production)
- ✅ Check bottom-left corner (gear icon)

### Types not working?
- ✅ Ensure preview component has same props interface as production
- ✅ Run `pnpm tsc --noEmit` to check for errors

### Build failing?
- ✅ Verify no syntax errors in preview components
- ✅ Check imports are correct
- ✅ Ensure all dependencies installed

## Best Practices

1. **Keep preview isolated**: Never import preview code in production files until migration
2. **Match prop interfaces**: Ensure preview components accept same props as production
3. **Test thoroughly**: Toggle flags on/off multiple times to verify both versions work
4. **Document changes**: Add comments explaining what changed in preview version
5. **Clean up**: Delete preview files and flags after successful migration
6. **Version control**: Commit preview files separately from production changes

## Security Notes

- Preview system is **development-only** and automatically disabled in production
- All flag checks verify `NODE_ENV` and `NEXT_PUBLIC_ENABLE_PREVIEW`
- localStorage flags are client-side only (not sent to server)
- No sensitive data should be stored in preview components

## FAQ

**Q: Can I use this in production?**
A: No, it's designed for local development only. All preview logic is stripped in production builds.

**Q: Do I need PostHog for this to work?**
A: No, this uses simple localStorage. PostHog integration is optional and not required.

**Q: What happens if I forget to disable a flag?**
A: Flags are stored in localStorage per-browser. They only affect your local machine.

**Q: Can I share a preview with my team?**
A: Use URL params: `?preview=flag_name`. Each team member needs `NEXT_PUBLIC_ENABLE_PREVIEW=true` in their `.env.local`.

**Q: How do I test mobile previews?**
A: Use browser dev tools device emulation. Flags persist across browser refreshes.
