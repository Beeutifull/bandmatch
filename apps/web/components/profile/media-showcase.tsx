"use client";

import { Play, Star } from "lucide-react";
import { useState } from "react";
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

export function MediaShowcase({ media, ownerId, viewerId }: Props) {
  const [playingId, setPlayingId] = useState<string | null>(null);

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
                  playing={playingId === item.id}
                  onPlay={() => setPlayingId(item.id)}
                  onClose={() => setPlayingId(null)}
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
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt=""
                  className="w-full aspect-[9/16] object-cover rounded-xl"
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
    </div>
  );
}

function VideoCard({
  item,
  playing,
  onPlay,
  onClose,
}: {
  item: MediaItem;
  playing: boolean;
  onPlay: () => void;
  onClose: () => void;
}) {
  if (playing) {
    return (
      <div className="relative rounded-xl overflow-hidden bg-black aspect-[9/16]">
        <video
          src={item.url}
          controls
          autoPlay
          className="w-full h-full object-contain"
          onEnded={onClose}
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onPlay}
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
