
> news-aggregator@0.1.0 lint /Users/tszfungwan/Repo/news-aggregator
> eslint


/Users/tszfungwan/Repo/news-aggregator/src/app/(app)/onboarding/page.tsx
  128:18  error  `'` can be escaped with `&apos;`, `&lsquo;`, `&#39;`, `&rsquo;`  react/no-unescaped-entities

/Users/tszfungwan/Repo/news-aggregator/src/app/(app)/story/[id]/StoryDetailContent.tsx
    9:10  warning  'cn' is defined but never used                                                                                                                                                                                                                                                           @typescript-eslint/no-unused-vars
  101:13  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element

/Users/tszfungwan/Repo/news-aggregator/src/app/(app)/story/[id]/page.tsx
  1:10  warning  'Card' is defined but never used             @typescript-eslint/no-unused-vars
  1:16  warning  'CardContent' is defined but never used      @typescript-eslint/no-unused-vars
  1:29  warning  'CardDescription' is defined but never used  @typescript-eslint/no-unused-vars
  1:46  warning  'CardHeader' is defined but never used       @typescript-eslint/no-unused-vars
  1:58  warning  'CardTitle' is defined but never used        @typescript-eslint/no-unused-vars
  2:10  warning  'Button' is defined but never used           @typescript-eslint/no-unused-vars
  3:8   warning  'Link' is defined but never used             @typescript-eslint/no-unused-vars

/Users/tszfungwan/Repo/news-aggregator/src/components/StoryCard.tsx
  20:13  warning  Using `<img>` could result in slower LCP and higher bandwidth. Consider using `<Image />` from `next/image` or a custom image loader to automatically optimize images. This may incur additional usage or cost from your provider. See: https://nextjs.org/docs/messages/no-img-element  @next/next/no-img-element

✖ 11 problems (1 error, 10 warnings)

 ELIFECYCLE  Command failed with exit code 1.
