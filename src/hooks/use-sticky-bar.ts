"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Hook that returns true when the ref element is NOT visible in viewport.
 * Used for sticky mobile CTA bar — shows when inline buttons scroll out of view.
 * Only active on mobile (< 640px via matchMedia).
 */
export function useStickyBar(ref: RefObject<HTMLDivElement | null>): boolean {
  const [isSticky, setIsSticky] = useState(false);

  useEffect(() => {
    // Only activate on mobile
    const mobileQuery = window.matchMedia("(max-width: 639px)");
    if (!mobileQuery.matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsSticky(false);
      return;
    }

    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsSticky(!entry.isIntersecting);
      },
      { threshold: 0 },
    );

    observer.observe(element);

    const handleResize = (e: MediaQueryListEvent) => {
      if (!e.matches) {
        setIsSticky(false);
      }
    };
    mobileQuery.addEventListener("change", handleResize);

    return () => {
      observer.disconnect();
      mobileQuery.removeEventListener("change", handleResize);
    };
  }, [ref]);

  return isSticky;
}
