import { z } from "zod";

/**
 * Detect strings that end mid-clause or contain stray multibyte garbage —
 * the tell-tale shapes of `max_output_tokens` truncation we saw in Stage B2
 * output (e.g. `"…vendor owners ("`, `"…teacher tools, L"`, `"…continuity,替"`).
 *
 * Returns false if the string looks truncated; true if it looks complete.
 */
export function endsComplete(s: string): boolean {
  const trimmed = s.trim();
  if (trimmed.length === 0) return false;

  // Trailing punctuation / open brackets / connectors that signal a dropped
  // tail. A well-formed string should never end on one of these.
  if (/[(,;:\-–—/[{]$/.test(trimmed)) return false;

  // Stray CJK character in an otherwise-English string — multibyte boundary
  // corruption (e.g. `"…continuity,替"`). We accept strings that are
  // *mostly* CJK (some bullets may be localized), but flag a single stray
  // CJK char at the tail.
  if (/[一-鿿぀-ヿ]/.test(trimmed)) {
    const cjkCount = (trimmed.match(/[一-鿿぀-ヿ]/g) || []).length;
    if (cjkCount <= 2 && trimmed.length > 20) return false;
  }

  // Ends with a dangling conjunction / preposition / auxiliary — nothing
  // completes cleanly on "and", "or", "while", "before", "as", etc.
  if (
    /\b(and|or|but|nor|yet|so|while|before|after|then|per|via|from|to|in|on|at|with|for|of|as|by|is|are|was|were|has|have|had|the|a|an)$/i.test(
      trimmed,
    )
  ) {
    return false;
  }

  return true;
}

/** Zod refinement for strings that must be complete phrases. */
export const completePhraseRefinement = (val: string): boolean =>
  endsComplete(val);

/** Build a string schema that enforces min/max length AND completeness. */
export function completeString(min: number, max: number) {
  return z.string().min(min).max(max).refine(completePhraseRefinement, {
    message:
      "Output appears truncated mid-clause (ends with dangling punctuation, conjunction, or stray multibyte character)",
  });
}
