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
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteMedia, reorderMedia, setFeaturedMedia } from "@/actions/media";
import { Button } from "@/components/ui/button";
import { ImageCropDialog } from "@/components/ui/image-crop-dialog";
import { useMediaRealtime } from "@/hooks/use-media-realtime";
import { MEDIA_LIMITS } from "@/lib/validators";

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
        subtitle={`${videos.length} / ${MEDIA_LIMITS.MAX_VIDEOS_PER_USER} videa • Max ${Math.round(MEDIA_LIMITS.MAX_VIDEO_DURATION_SECONDS / 60)} min, prihvataju se svi formati (transkodirani automatski)`}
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
  const router = useRouter();
  const [order, setOrder] = useState(items.map((i) => i.id));
  const [uploading, setUploading] = useState(false);
  const [imageCropFile, setImageCropFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Greška pri upload-u");
        return;
      }
      if (type === "video" && data.status === "PROCESSING") {
        toast.success("Video se obrađuje — za duže snimke može potrajati nekoliko minuta.");
      } else {
        toast.success("Upload uspešan");
      }
      router.refresh();
    } catch {
      toast.error("Greška pri upload-u");
    } finally {
      setUploading(false);
    }
  }

  const ordered = order
    .map((id) => items.find((i) => i.id === id))
    .filter((i): i is MediaItem => !!i);

  const canUpload = items.length < maxItems;
  const accept =
    type === "video"
      ? "video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.mkv,.avi"
      : // Bez HEIC/HEIF — browser ih ne renderuje u <img>/kropere (crn preview).
        // Na iOS-u ovaj accept tera Safari da HEIC sam konvertuje u JPEG pri izboru.
        "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

  const triggerUpload = () => fileInputRef.current?.click();
  const Icon = type === "video" ? Video : ImageIcon;
  const label = type === "video" ? "Dodaj video" : "Dodaj sliku";

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            if (type === "image") {
              setImageCropFile(file);
            } else {
              handleFile(file);
            }
          }
          e.target.value = "";
        }}
        disabled={!canUpload || uploading}
      />

      {type === "image" && (
        <ImageCropDialog
          open={!!imageCropFile}
          onOpenChange={(v) => {
            if (!v) setImageCropFile(null);
          }}
          file={imageCropFile}
          aspect={9 / 16}
          cropShape="rect"
          title="Kadriraj sliku"
          description="Prevuci i zumiraj — format 9:16 kao na profilu."
          outputWidth={1080}
          outputHeight={1920}
          onCropped={(f) => {
            setImageCropFile(null);
            handleFile(f);
          }}
        />
      )}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-lg">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={!canUpload || uploading}
          onClick={triggerUpload}
          title={!canUpload ? `Dosegao si limit od ${maxItems}` : undefined}
        >
          <Icon className="h-4 w-4 mr-2" />
          {uploading ? "Uploadovanje..." : label}
        </Button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={order} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {ordered.map((item) => (
              <SortableCard key={item.id} item={item} />
            ))}
            {Array.from({ length: Math.max(0, maxItems - ordered.length) }).map((_, i) => (
              <EmptySlot
                key={`empty-${i}`}
                type={type}
                onClick={canUpload && !uploading ? triggerUpload : undefined}
                uploading={uploading}
              />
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

function EmptySlot({
  type,
  onClick,
  uploading,
}: {
  type: "video" | "image";
  onClick?: () => void;
  uploading?: boolean;
}) {
  const Icon = type === "video" ? Video : ImageIcon;
  const label = type === "video" ? "Uploadaj video" : "Uploadaj sliku";
  const interactive = !!onClick;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!interactive}
      className={`aspect-[9/16] rounded-xl border-2 border-dashed border-border bg-card/40 flex flex-col items-center justify-center gap-1 text-muted-foreground ${
        interactive
          ? "cursor-pointer hover:border-primary/60 hover:bg-card/60 transition-colors"
          : "cursor-not-allowed"
      }`}
    >
      {uploading ? (
        <Loader2 className="h-6 w-6 animate-spin opacity-70" />
      ) : (
        <>
          <Icon className="h-6 w-6 opacity-50" />
          <span className="text-xs opacity-70">{label}</span>
        </>
      )}
    </button>
  );
}
