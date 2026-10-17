"use client";

import { useEffect, useState } from "react";

type Props = {
  src: string;
  /** Lakša, uspravno isečena verzija za telefone (širina ispod 768 px). */
  srcMobile?: string;
  srcWebm?: string;
  poster?: string;
  className?: string;
  gradient?: string;
};

export function VideoBackground({
  src,
  srcMobile,
  srcWebm,
  poster,
  className,
  gradient = "bg-gradient-to-br from-[#1a1523] via-[#2d1b4e] to-[#4a1d7a]",
}: Props) {
  const [shouldPlay, setShouldPlay] = useState(false);
  const [videoSrc, setVideoSrc] = useState(src);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Ušteda podataka (Data Saver): ostaje poster, bez preuzimanja videa.
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      ?.saveData;

    if (mqMotion.matches || saveData) {
      setShouldPlay(false);
      return;
    }

    // Telefon dobija manju, uspravnu verziju (oko 1 MB umesto 2 MB).
    const isPhone = window.matchMedia("(max-width: 767px)").matches;
    const chosen = isPhone && srcMobile ? srcMobile : src;
    setVideoSrc(chosen);

    // Probe whichever file the browser prefers — try webm first if provided.
    const candidates = srcWebm && !isPhone ? [srcWebm, chosen] : [chosen];
    Promise.any(
      candidates.map((url) =>
        fetch(url, { method: "HEAD" }).then((r) => {
          if (!r.ok) throw new Error("missing");
          return url;
        }),
      ),
    )
      .then(() => setShouldPlay(true))
      .catch(() => setShouldPlay(false));
  }, [src, srcMobile, srcWebm]);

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
      {srcWebm && videoSrc === src && <source src={srcWebm} type="video/webm" />}
      <source src={videoSrc} type="video/mp4" />
    </video>
  );
}
