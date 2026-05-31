"use client";

import { useEffect, useState } from "react";

type Props = {
  src: string;
  srcWebm?: string;
  poster?: string;
  className?: string;
  gradient?: string;
};

export function VideoBackground({
  src,
  srcWebm,
  poster,
  className,
  gradient = "bg-gradient-to-br from-[#1a1523] via-[#2d1b4e] to-[#4a1d7a]",
}: Props) {
  const [shouldPlay, setShouldPlay] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mqDesktop = window.matchMedia("(min-width: 768px)");

    if (mqMotion.matches) {
      setShouldPlay(false);
      return;
    }
    if (!mqDesktop.matches) {
      setShouldPlay(false);
      return;
    }

    // Probe whichever file the browser prefers — try webm first if provided.
    const candidates = srcWebm ? [srcWebm, src] : [src];
    Promise.any(
      candidates.map((url) =>
        fetch(url, { method: "HEAD" }).then((r) => {
          if (!r.ok) throw new Error("missing");
          return url;
        })
      )
    )
      .then(() => setShouldPlay(true))
      .catch(() => setShouldPlay(false));
  }, [src, srcWebm]);

  if (!shouldPlay) {
    return <div aria-hidden className={`${gradient} ${className ?? ""}`} />;
  }

  return (
    <video
      aria-hidden
      autoPlay
      loop
      muted
      playsInline
      poster={poster}
      className={`object-cover w-full h-full ${className ?? ""}`}
    >
      {srcWebm && <source src={srcWebm} type="video/webm" />}
      <source src={src} type="video/mp4" />
    </video>
  );
}
