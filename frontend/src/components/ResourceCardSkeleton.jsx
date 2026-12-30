/*
  ResourceCardSkeleton.jsx — the loading twin of ResourceCard.

  While the catalog request is on its way, we show these pulsing grey blocks
  in the SAME layout as the real card (cover, pills, title, author, text).
  WHY: when the data arrives, the real cards replace the skeleton in the
  exact same spots, so the page does not jump or flash blank.
  The .skeleton class is theme-aware (soft purple-grey in Wood, soft light
  grey in Emerald) and pulses with Tailwind's animate-pulse.
*/
export default function ResourceCardSkeleton() {
  return (
    // aria-hidden because a screen reader gets the loading message from the page.
    <div
      className="overflow-hidden rounded-2xl border border-royal/10 bg-card shadow-soft"
      aria-hidden="true"
    >
      {/* Cover placeholder. */}
      <div className="skeleton h-40 w-full rounded-none" />

      <div className="p-5">
        {/* Two small pill placeholders. */}
        <div className="flex items-center justify-between gap-3">
          <div className="skeleton h-6 w-20 rounded-full" />
          <div className="skeleton h-6 w-28 rounded-full" />
        </div>

        {/* Title (two lines) and author. */}
        <div className="skeleton mt-4 h-5 w-4/5" />
        <div className="skeleton mt-2 h-5 w-3/5" />
        <div className="skeleton mt-3 h-4 w-2/5" />

        {/* Description snippet (two lines). */}
        <div className="skeleton mt-4 h-3.5 w-full" />
        <div className="skeleton mt-2 h-3.5 w-2/3" />

        {/* "View details" placeholder. */}
        <div className="skeleton mt-6 h-4 w-28" />
      </div>
    </div>
  );
}
