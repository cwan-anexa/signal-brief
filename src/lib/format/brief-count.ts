/**
 * Format brief count: round down to nearest 100 with "+" suffix
 * e.g., 1234 → "1,200+", 500 → "500+", 99 → not displayed
 */
export function formatBriefCount(count: number): string {
  const rounded = Math.floor(count / 100) * 100;
  return `${rounded.toLocaleString()}+`;
}
