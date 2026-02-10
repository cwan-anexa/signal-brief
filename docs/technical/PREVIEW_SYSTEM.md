# Preview System Quick Start

## Overview

The preview system allows you to safely test v0.dev components without overwriting production code. It uses localStorage-based feature flags for instant toggling during development.

## Why Use This?

✅ **Safe experimentation** - Test v0 components without touching production
✅ **Instant comparison** - Toggle between old and new with one click
✅ **Zero risk** - Preview code never affects production builds
✅ **No external dependencies** - Works offline with localStorage

## 5-Minute Setup

### 1. Enable Preview Mode

Already done! Check `.env.local`:
```bash
NEXT_PUBLIC_ENABLE_PREVIEW=true
```

### 2. Start Dev Server

```bash
pnpm dev
```

### 3. Find the Toolbar

Look for the **gear icon** (⚙️) in the bottom-left corner. Click it to open preview controls.

### 4. Test It Out

Open any page and look for the toolbar. The badge shows how many preview flags are currently enabled.

## Basic Workflow

### A. Drop in v0 Component

1. **Export component from v0.dev**
2. **Save to** `src/components/preview/YourComponent.tsx`
3. **Ensure it exports** the component:
   ```tsx
   export function YourComponent(props) {
     // ... v0 generated code
   }
   ```

### B. Add Feature Flag

Edit `src/lib/preview/feature-flags.ts`:

```typescript
export const PreviewFlags = {
  // ... existing flags
  YOUR_COMPONENT: "preview_your_component", // Add this line
} as const;
```

### C. Wire It Up

In your page/component:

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

### D. Enable & Test

**Option 1: Use Toolbar**
- Click gear icon (⚙️)
- Find your component flag
- Toggle it on
- See yellow "PREVIEW" badge

**Option 2: Use URL**
```
http://localhost:3000/your-page?preview=preview_your_component
```

**Option 3: Use Console**
```javascript
localStorage.setItem('preview_flag_preview_your_component', 'true')
location.reload()
```

### E. Compare Versions

Toggle the flag on/off in the toolbar to compare:
- **ON** = Preview version (v0 component)
- **OFF** = Production version (current code)

## Real Example

Let's say you want to preview a new feed design from v0:

### 1. Add Flag
```typescript
// src/lib/preview/feature-flags.ts
export const PreviewFlags = {
  FEED_CONTENT: "preview_feed_content",
  // ... rest
} as const;
```

### 2. Save v0 Component
```
src/components/preview/FeedContent.tsx  ← Paste v0 code here
```

### 3. Wire Up
```tsx
// src/app/(app)/feed/page.tsx
import { PreviewResolver } from "@/lib/preview/component-resolver";
import { PreviewFlags } from "@/lib/preview/feature-flags";
import { FeedContent } from "./FeedContent"; // Production version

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

### 4. Test
- Open `http://localhost:3000/feed`
- Click toolbar → Enable "FEED_CONTENT"
- See yellow "PREVIEW" badge
- Toggle on/off to compare

## Migration to Production

When you're ready to ship the preview version:

### 1. Verify It Works
```bash
pnpm tsc --noEmit  # No type errors
pnpm build         # Builds successfully
```

### 2. Replace Production File
```bash
# Backup old version (optional)
cp src/app/(app)/feed/FeedContent.tsx src/app/(app)/feed/FeedContent.backup.tsx

# Move preview to production
mv src/components/preview/FeedContent.tsx src/app/(app)/feed/FeedContent.tsx
```

### 3. Remove Resolver Wrapper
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

### 4. Clean Up
- Delete backup file if no longer needed
- Remove flag from `PreviewFlags` enum (optional)
- Commit changes

## Toolbar Features

**Gear Icon (⚙️)** - Bottom-left corner
- **Badge** - Shows count of enabled flags
- **Quick Tips** - Usage instructions
- **Flag List** - All available preview flags
- **Reset Button** - Disable all flags and reload

**Tips:**
- Flags persist across page refreshes (stored in localStorage)
- Changes sync across browser tabs
- Yellow "PREVIEW" badge shows on active preview components

## File Locations

```
src/
├── lib/preview/
│   ├── feature-flags.ts          # Add your flags here
│   ├── component-resolver.tsx    # PreviewResolver component
│   └── README.md                 # Detailed documentation
│
├── components/preview/
│   ├── PreviewToolbar.tsx        # The gear icon toolbar
│   ├── ExampleComponent.tsx      # Sample preview component
│   └── [YourComponents.tsx]      # Your v0 components go here
│
└── app/layout.tsx                # Toolbar is added here
```

## Troubleshooting

### Toolbar Not Showing?
- ✅ Check `NEXT_PUBLIC_ENABLE_PREVIEW=true` in `.env.local`
- ✅ Restart dev server: `pnpm dev`
- ✅ Look in bottom-left corner
- ✅ Only visible in development (never production)

### Preview Not Loading?
- ✅ Enable flag in toolbar
- ✅ Check browser console for errors
- ✅ Verify preview component file exists
- ✅ Check import path is correct

### Build Failing?
- ✅ Run `pnpm tsc --noEmit` to find type errors
- ✅ Check preview component syntax
- ✅ Verify all imports are correct

## Advanced Usage

### Pass Props to Preview
```tsx
<PreviewResolver
  flagKey={PreviewFlags.YOUR_COMPONENT}
  production={ProductionComponent}
  preview={() => import("@/components/preview/YourComponent")}
  props={{ title: "Hello", count: 42 }}
/>
```

### Custom Loading State
```tsx
<PreviewResolver
  flagKey={PreviewFlags.YOUR_COMPONENT}
  production={ProductionComponent}
  preview={() => import("@/components/preview/YourComponent")}
  fallback={<div className="animate-pulse">Loading preview...</div>}
/>
```

### HOC Pattern
```tsx
const MyComponentWithPreview = withPreview(
  PreviewFlags.MY_COMPONENT,
  MyComponent,
  () => import("@/components/preview/MyComponent")
);

export default function MyPage() {
  return <MyComponentWithPreview />;
}
```

## Best Practices

1. **Keep preview isolated** - Don't import preview code in production files
2. **Match interfaces** - Ensure preview component accepts same props as production
3. **Test both versions** - Toggle flag multiple times to verify
4. **Clean up** - Delete preview files after successful migration
5. **Document changes** - Add comments explaining what changed

## Security

- ✅ Development-only (automatically disabled in production)
- ✅ No server-side code (client-side only)
- ✅ localStorage is browser-local (not shared across devices)
- ✅ No sensitive data in preview components

## Learn More

- **Full Documentation:** `src/lib/preview/README.md`
- **Example Component:** `src/components/preview/ExampleComponent.tsx`
- **Type Definitions:** `src/lib/preview/feature-flags.ts`

## Quick Reference

| Action | Command |
|--------|---------|
| Enable preview mode | Set `NEXT_PUBLIC_ENABLE_PREVIEW=true` in `.env.local` |
| Open toolbar | Click gear icon (⚙️) bottom-left |
| Add flag | Edit `PreviewFlags` in `feature-flags.ts` |
| Save v0 component | `src/components/preview/YourComponent.tsx` |
| Enable via URL | `?preview=flag_name` |
| Reset all flags | Click "Reset All & Reload" in toolbar |
| Type check | `pnpm tsc --noEmit` |
| Build test | `pnpm build` |

## Support

If you encounter issues:
1. Check this guide first
2. Read `src/lib/preview/README.md` for detailed docs
3. Check browser console for errors
4. Verify all file paths and imports

---

**Ready to start?** Just drop your v0 component into `src/components/preview/` and follow steps A-E above! 🚀
