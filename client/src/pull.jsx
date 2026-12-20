import { useEffect, useRef, useState } from "react";

const SLOP = 12; // px of movement before deciding what the gesture is
const TRIGGER = 70; // indicator travel needed to refresh (about 140px of finger travel)
const MAX = 96;

export const RefreshIcon = ({ spin, style }) => (
  <svg viewBox="0 0 24 24" className={`h-5 w-5 ${spin ? "animate-spin" : ""}`} style={style} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 12a8 8 0 1 1-2.34-5.66" />
    <path d="M20 4v5h-5" />
  </svg>
);

// Swipe down while the page is at the very top. Ignores sideways and upward swipes, mid-page scrolling,
// multi-touch, and anything while a dialog or the menu is open (`blocked`).
export function usePullToRefresh({ enabled, blocked, onRefresh }) {
  const [pull, setPull] = useState(0);
  const cb = useRef({ blocked, onRefresh });
  cb.current = { blocked, onRefresh };

  useEffect(() => {
    if (!enabled) return;
    let start = null, pulling = false, distance = 0;
    const end = () => { start = null; pulling = false; distance = 0; setPull(0); };
    const onStart = (e) => {
      end();
      if (e.touches.length !== 1 || window.scrollY > 0 || cb.current.blocked) return;
      if (document.querySelector("[role=dialog]") || e.target.closest("select, textarea, input")) return;
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onMove = (e) => {
      if (!start) return;
      if (e.touches.length !== 1 || window.scrollY > 0) return end();
      const dx = e.touches[0].clientX - start.x, dy = e.touches[0].clientY - start.y;
      if (!pulling) {
        if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
        if (dy <= 0 || dy < Math.abs(dx) * 1.5) return end(); // not a clear downward swipe
        pulling = true;
      }
      if (e.cancelable) e.preventDefault(); // stop the WebView's own overscroll while pulling
      distance = Math.max(0, Math.min((dy - SLOP) * 0.5, MAX));
      setPull(distance);
    };
    const onEnd = () => { const go = pulling && distance >= TRIGGER; end(); if (go) cb.current.onRefresh(); };

    document.documentElement.style.overscrollBehaviorY = "contain";
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", end);
    return () => {
      document.documentElement.style.overscrollBehaviorY = "";
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", end);
    };
  }, [enabled]);

  return { pull, armed: pull >= TRIGGER };
}

export function PullIndicator({ pull, armed, refreshing }) {
  if (!pull && !refreshing) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-20 flex justify-center md:left-60" role="status">
      <div className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-xs font-medium text-forest shadow-md" style={pull ? { transform: `translateY(${pull / 2}px)` } : undefined}>
        <RefreshIcon spin={!pull} style={pull ? { transform: `rotate(${pull * 4}deg)` } : undefined} />
        {pull ? (armed ? "Release to refresh" : "Pull to refresh") : "Refreshing…"}
      </div>
    </div>
  );
}
