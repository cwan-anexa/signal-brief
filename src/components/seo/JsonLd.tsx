export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // Escape </script> sequences to prevent XSS breakout from JSON-LD
  const safeJson = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}
