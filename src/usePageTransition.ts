import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

export function usePageTransition() {
  const [hash, setHash] = useState(location.hash);
  const pageRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const page = pageRef.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const restoration = history.scrollRestoration;
    history.scrollRestoration = "manual";
    let fade: Animation | undefined;

    function stopFade() {
      if (!fade) return;
      fade.onfinish = null;
      fade.cancel();
      fade = undefined;
    }

    function showDestination() {
      stopFade();
      // Read the latest URL at the swap, even after several rapid clicks.
      flushSync(() => setHash(location.hash));
      window.scrollTo(0, 0);
      if (!reduced.matches && page.animate) {
        fade = page.animate(
          { opacity: [0, 1] },
          { duration: 220, easing: "ease-out" },
        );
      }
    }

    function navigate() {
      if (reduced.matches || !page.animate) {
        showDestination();
        return;
      }
      const opacity = Number(getComputedStyle(page).opacity);
      stopFade();
      fade = page.animate(
        { opacity: [opacity, 0] },
        {
          duration: 150 * opacity,
          easing: "ease-in",
          fill: "forwards",
        },
      );
      fade.onfinish = showDestination;
    }

    function motionChanged() {
      if (reduced.matches && fade?.playState === "running") showDestination();
    }

    window.addEventListener("hashchange", navigate);
    reduced.addEventListener("change", motionChanged);
    return () => {
      stopFade();
      history.scrollRestoration = restoration;
      window.removeEventListener("hashchange", navigate);
      reduced.removeEventListener("change", motionChanged);
    };
  }, []);
  return { hash, pageRef };
}
