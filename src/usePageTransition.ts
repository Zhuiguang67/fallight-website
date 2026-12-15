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
    let entryIndex = window.navigation?.currentEntry?.index;
    let speed = 1;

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
          { duration: 600 / speed, easing: "ease-out" },
        );
      }
    }

    function navigate(event: HashChangeEvent) {
      const nextIndex = window.navigation?.currentEntry?.index;
      const back =
        nextIndex != null && entryIndex != null && nextIndex < entryIndex;
      entryIndex = nextIndex;
      // Returning through a link adds a history entry even when moving up a level.
      const from = new URL(event.oldURL).hash;
      const to = new URL(event.newURL).hash;
      speed = back || !to || from.startsWith(to + "/") ? 2 : 1;
      if (reduced.matches || !page.animate) {
        showDestination();
        return;
      }
      const opacity = Number(getComputedStyle(page).opacity);
      stopFade();
      fade = page.animate(
        { opacity: [opacity, 0] },
        {
          duration: (400 * opacity) / speed,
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
