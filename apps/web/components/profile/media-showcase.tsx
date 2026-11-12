"use client";

import { Play, Star, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ReportButton } from "@/components/profile/report-button";

interface MediaItem {
  id: string;
  type: "VIDEO" | "IMAGE" | "AUDIO";
  status: string;
  url: string;
  thumbnailUrl: string | null;
  duration: number | null;
  featured: boolean;
  hiddenAt: Date | null;
  hiddenReason: string | null;
}

interface Props {
  media: MediaItem[];
  ownerId: string;
  viewerId?: string;
}

type LightboxItem = { url: string; kind: "image" | "video"; poster?: string };

export function MediaShowcase({ media, ownerId, viewerId }: Props) {
  const [lightbox, setLightbox] = useState<LightboxItem | null>(null);

  // Filter to READY only, sort featured first then by sortOrder (already sorted by DB)
  const ready = media.filter((m) => m.status === "READY");
  const videos = ready.filter((m) => m.type === "VIDEO");
  const images = ready.filter((m) => m.type === "IMAGE");

  // Featured video (if any) goes first
  const sortedVideos = [...videos].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

  const canReport = !!viewerId && viewerId !== ownerId;

  if (videos.length === 0 && images.length === 0) return null;

  return (
    <div className="space-y-6">
      {/* Videos */}
      {sortedVideos.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xl font-semibold text-primary">Video showcase</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {sortedVideos.map((item) => (
              <div key={item.id} className="relative">
                <VideoCard
                  item={item}
                  onOpen={() =>
                    setLightbox({
                      url: item.url,
                      kind: "video",
                      poster: item.thumbnailUrl ?? undefined,
                    })
                  }
                />
                {item.hiddenAt ? (
                  <div className="absolute top-2 left-2 z-10 bg-red-500/90 text-white text-xs px-2 py-1 rounded shadow">
                    Sakriveno{item.hiddenReason ? `: ${item.hiddenReason}` : ""}
                  </div>
                ) : null}
                {canReport && (
                  <div className="absolute top-2 right-2 z-10">
                    <ReportButton
                      target={{ type: "MEDIA", mediaId: item.id, ownerId }}
                      triggerVariant="menu-item"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Images */}
      {images.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xl font-semibold text-primary">Slike</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {images.map((item) => (
              <div key={item.id} className="relative">
                <button
                  type="button"
                  onClick={() => setLightbox({ url: item.url, kind: "image" })}
                  className="block w-full cursor-pointer"
                  aria-label="Otvori sliku"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt=""
                    className="w-full aspect-[9/16] object-cover rounded-xl"
                  />
                </button>
                {item.hiddenAt ? (
                  <div className="absolute top-2 left-2 z-10 bg-red-500/90 text-white text-xs px-2 py-1 rounded shadow">
                    Sakriveno{item.hiddenReason ? `: ${item.hiddenReason}` : ""}
                  </div>
                ) : null}
                {canReport && (
                  <div className="absolute top-2 right-2 z-10">
                    <ReportButton
                      target={{ type: "MEDIA", mediaId: item.id, ownerId }}
                      triggerVariant="menu-item"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {lightbox && <Lightbox item={lightbox} onClose={() => setLightbox(null)} />}
    </div>
  );
}

function Lightbox({ item, onClose }: { item: LightboxItem; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    // Spreči skrol pozadine dok je modal otvoren
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  // Portal u <body>: unutar stranice profila modal je zarobljen u njenom sloju,
  // pa je gornja traka na telefonu prekrivala dugme za zatvaranje.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop — klik zatvara (dugme radi i tastaturom) */}
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 cursor-zoom-out"
        aria-label="Zatvori"
      />
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
        aria-label="Zatvori"
      >
        <X className="h-5 w-5" />
      </button>
      {item.kind === "video" ? (
        <video
          src={item.url}
          poster={item.poster}
          controls
          autoPlay
          playsInline
          className="relative max-h-full max-w-full object-contain rounded-lg bg-black"
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.url}
          alt=""
          className="relative max-h-full max-w-full object-contain rounded-lg"
        />
      )}
    </div>,
    document.body,
  );
}

function VideoCard({ item, onOpen }: { item: MediaItem; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="relative group rounded-xl overflow-hidden bg-card border border-border aspect-[9/16] w-full"
      aria-label="Pusti video"
    >
      {item.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.thumbnailUrl}
          alt=""
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div className="w-full h-full bg-muted" />
      )}
      {/* Play button overlay */}
      <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/20 transition-colors">
        <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center">
          <Play className="h-6 w-6 text-black fill-current ml-1" />
        </div>
      </div>
      {/* Duration */}
      {item.duration && (
        <span className="absolute bottom-2 right-2 bg-black/70 text-white text-xs font-medium px-2 py-0.5 rounded">
          {item.duration}s
        </span>
      )}
      {/* Featured */}
      {item.featured && (
        <span className="absolute top-2 left-2 bg-primary text-white text-xs font-semibold px-2 py-0.5 rounded flex items-center gap-1">
          <Star className="h-3 w-3 fill-current" />
          Featured
        </span>
      )}
    </button>
  );
}
