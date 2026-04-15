"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AlertCircle, Clock, GripVertical, ImageIcon, Loader2, Star, Trash2, Video } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteMedia, reorderMedia, setFeaturedMedia } from "@/actions/media";
import { useMediaRealtime } from "@/hooks/use-media-realtime";
import { MEDIA_LIMITS } from "@/lib/validators";
import { MediaUploadButton } from "./media-upload-button";

interface MediaItem {
  id: string;
  type: "VIDEO" | "IMAGE" | "AUDIO";
  status: "UPLOADING" | "PROCESSING" | "READY" | "FAILED";
  url: string;
  thumbnailUrl: string | null;
  duration: number | null;
  featured: boolean;
  errorMessage: string | null;
}

interface Props {
  videos: MediaItem[];
  images: MediaItem[];
}

export function MediaShowcaseEditor({ videos, images }: Props) {
  useMediaRealtime();

  return (
    <div className="space-y-8">
      <Section
        title="Video showcase"
        subtitle={`${videos.length} / ${MEDIA_LIMITS.MAX_VIDEOS_PER_USER} videa • Max 60s, prihvataju se svi formati (transkodirani automatski)`}
        items={videos}
        type="video"
        maxItems={MEDIA_LIMITS.MAX_VIDEOS_PER_USER}
      />
      <Section
        title="Slike"
        subtitle={`${images.length} / ${MEDIA_LIMITS.MAX_IMAGES_PER_USER} slika • Automatski resize + WebP kompresija`}
        items={images}
        type="image"
        maxItems={MEDIA_LIMITS.MAX_IMAGES_PER_USER}
      />
    </div>
  );
}

function Section({
  title,
  subtitle,
  items,
  type,
  maxItems,
}: {
  title: string;
  subtitle: string;
  items: MediaItem[];
  type: "video" | "image";
  maxItems: number;
}) {
  const [order, setOrder] = useState(items.map((i) => i.id));

  useEffect(() => {
    setOrder(items.map((i) => i.id));
  }, [items]);

  const [, startTransition] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = order.indexOf(active.id as string);
    const newIndex = order.indexOf(over.id as string);
    const newOrder = arrayMove(order, oldIndex, newIndex);
    setOrder(newOrder); // optimistic

    startTransition(async () => {
      const result = await reorderMedia(newOrder);
      if ("error" in result) {
        toast.error(result.error);
        setOrder(items.map((i) => i.id)); // rollback
      }
    });
  }

  const ordered = order
    .map((id) => items.find((i) => i.id === id))
    .filter((i): i is MediaItem => !!i);

  const canUpload = items.length < maxItems;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-lg">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <MediaUploadButton
          type={type}
          disabled={!canUpload}
          disabledReason={`Dosegao si limit od ${maxItems}`}
        />
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={order} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {ordered.map((item) => (
              <SortableCard key={item.id} item={item} />
            ))}
            {Array.from({ length: Math.max(0, maxItems - ordered.length) }).map((_, i) => (
              <EmptySlot key={`empty-${i}`} type={type} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function SortableCard({ item }: { item: MediaItem }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  function handleDelete() {
    if (!confirm("Obriši ovaj medij?")) return;
    startTransition(async () => {
      const result = await deleteMedia(item.id);
      if ("error" in result) {
        toast.error(result.error);
      } else {
        toast.success("Obrisano");
        router.refresh();
      }
    });
  }

  function handleFeature() {
    startTransition(async () => {
      const result = await setFeaturedMedia(item.featured ? null : item.id);
      if ("error" in result) {
        toast.error(result.error);
      } else {
        router.refresh();
      }
    });
  }

  const isProcessing = item.status === "PROCESSING" || item.status === "UPLOADING";
  const isFailed = item.status === "FAILED";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative rounded-xl overflow-hidden border ${
        item.featured ? "border-primary ring-2 ring-primary/30" : "border-border"
      } bg-card aspect-[9/16]`}
    >
      {/* Media preview */}
      {isProcessing ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/50">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground mt-2">Obrada u toku...</p>
        </div>
      ) : isFailed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-destructive/10 p-3">
          <AlertCircle className="h-6 w-6 text-destructive" />
          <p className="text-xs text-destructive mt-2 text-center">
            {item.errorMessage ?? "Greška"}
          </p>
        </div>
      ) : item.type === "VIDEO" ? (
        item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.thumbnailUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-muted" />
        )
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.url} alt="" className="w-full h-full object-cover" />
      )}

      {/* Duration badge (video only) */}
      {item.type === "VIDEO" && item.duration && !isProcessing && !isFailed && (
        <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] font-medium px-1.5 py-0.5 rounded">
          <Clock className="inline h-2.5 w-2.5 mr-0.5" />
          {item.duration}s
        </span>
      )}

      {/* Featured badge */}
      {item.featured && (
        <span className="absolute top-2 left-2 bg-primary text-white text-[10px] font-semibold px-1.5 py-0.5 rounded flex items-center gap-1">
          <Star className="h-2.5 w-2.5 fill-current" />
          Featured
        </span>
      )}

      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute top-2 right-2 p-1 rounded bg-black/50 text-white opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
        aria-label="Prevlači za promenu redosleda"
      >
        <GripVertical className="h-4 w-4" />
      </div>

      {/* Action buttons */}
      <div className="absolute bottom-2 left-2 flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
        {!isProcessing && !isFailed && (
          <button
            type="button"
            onClick={handleFeature}
            disabled={isPending}
            className="p-1.5 rounded bg-black/70 text-white hover:bg-black/90"
            aria-label={item.featured ? "Ukloni featured" : "Postavi kao featured"}
          >
            <Star className={`h-3.5 w-3.5 ${item.featured ? "fill-current text-amber-400" : ""}`} />
          </button>
        )}
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          className="p-1.5 rounded bg-black/70 text-white hover:bg-destructive"
          aria-label="Obriši medij"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function EmptySlot({ type }: { type: "video" | "image" }) {
  const Icon = type === "video" ? Video : ImageIcon;
  const label = type === "video" ? "Uploadaj video" : "Uploadaj sliku";
  return (
    <div className="aspect-[9/16] rounded-xl border-2 border-dashed border-border bg-card/40 flex flex-col items-center justify-center gap-1 text-muted-foreground">
      <Icon className="h-6 w-6 opacity-50" />
      <span className="text-xs opacity-70">{label}</span>
    </div>
  );
}
