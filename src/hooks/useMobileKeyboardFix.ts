"use client";

import { useEffect } from "react";

export function useMobileKeyboardFix() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // A helper to scroll the focused element into view
    const scrollToFocusedElement = (target: HTMLElement) => {
      // Small timeout to allow virtual keyboard to slide open and layout to adjust
      setTimeout(() => {
        if (target && document.activeElement === target) {
          target.scrollIntoView({
            behavior: "smooth",
            block: "center",
            inline: "nearest"
          });
        }
      }, 300);
    };

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.getAttribute("contenteditable") === "true")
      ) {
        scrollToFocusedElement(target);
      }
    };

    const handleFocusOut = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.getAttribute("contenteditable") === "true")
      ) {
        // Restore layout scroll position when keyboard closes
        setTimeout(() => {
          const activeEl = document.activeElement;
          const isStillEditing =
            activeEl &&
            (activeEl.tagName === "INPUT" ||
              activeEl.tagName === "TEXTAREA" ||
              activeEl.getAttribute("contenteditable") === "true");

          if (!isStillEditing) {
            // Scroll to the current position to trigger layout refresh
            // This corrects the iOS Safari scroll bug where the page remains scrolled up
            window.scrollTo({
              top: window.scrollY,
              left: 0,
              behavior: "smooth"
            });
          }
        }, 150);
      }
    };

    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("focusout", handleFocusOut);

    return () => {
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("focusout", handleFocusOut);
    };
  }, []);
}
