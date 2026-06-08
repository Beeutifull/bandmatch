/**
 * Reusable landing-style page backdrop for app pages: a subtle full-bleed grid
 * texture + ambient lime/violet glow, anchored to the top and fading down.
 *
 * Theme-aware (neutral grid lines + colored glow work in light and dark).
 * Negative insets cancel the (app) layout padding (px-4 sm:px-6 lg:px-10) so it
 * spans the whole main area with no visible box edges.
 *
 * Usage: place inside a `relative isolate` container, as the first child.
 *   <div className="relative isolate space-y-6">
 *     <GlassBackdrop />
 *     ...content...
 *   </div>
 */
export function GlassBackdrop() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute -top-4 -left-4 -right-4 sm:-left-6 sm:-right-6 lg:-left-10 lg:-right-10 h-[680px] -z-10"
        style={{
          background:
            "radial-gradient(55% 90% at 18% 0%, rgba(136,203,16,0.10), transparent 70%), radial-gradient(50% 90% at 82% 0%, rgba(195,111,239,0.12), transparent 70%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-4 -left-4 -right-4 sm:-left-6 sm:-right-6 lg:-left-10 lg:-right-10 h-[680px] -z-10"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(130,130,160,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(130,130,160,0.09) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "linear-gradient(to bottom, #000 0%, #000 28%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 0%, #000 28%, transparent 100%)",
        }}
      />
    </>
  );
}
