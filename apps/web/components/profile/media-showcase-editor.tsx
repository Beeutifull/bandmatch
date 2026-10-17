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
import {
  AlertCircle,
  Clock,
  GripVertical,
  ImageIcon,
  Loader2,
  RotateCcw,
  Star,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteMedia, reorderMedia, setFeaturedMedia } from "@/actions/media";
import { Button } from "@/components/ui/button";
import { CircularProgress } from "@/components/ui/circular-progress";
import { ImageCropDialog } from "@/components/ui/image-crop-dialog";
import { useMediaRealtime } from "@/hooks/use-media-realtime";
import { uploadVideoWithProgress } from "@/lib/upload/video-upload";
import { MEDIA_LIMITS } from "@/lib/validators";

/** In-flight video upload tracked client-side (before a server Media row exists). */
interface UploadJob {
  file: File;
  progress: number;
  phase: "uploading" | "error";
  error?: string;
}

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
        title="Video prikaz"
        subtitle={`${videos.length} / ${MEDIA_LIMITS.MAX_VIDEOS_PER_USER} videa • Najviše ${Math.round(MEDIA_LIMITS.MAX_VIDEO_DURATION_SECONDS / 60)} min, svi formati su podržani (automatski se konvertuju)`}
        items={videos}
        type="video"
        maxItems={MEDIA_LIMITS.MAX_VIDEOS_PER_USER}
      />
      <Section
        title="Slike"
        subtitle={`${images.length} / ${MEDIA_LIMITS.MAX_IMAGES_PER_USER} slika • Automatska promena veličine i kompresija`}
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
  const [uploadJob, setUploadJob] = useState<UploadJob | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [imageCropFile, setImageCropFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOrder(items.map((i) => i.id));
  }, [items]);

  const [, startTransition] = useTransition();

  // Stabilan id: dnd-kit inače broji instance različito na serveru i u browseru

  // (aria-describedby="DndDescribedBy-1" naspram "-2"), pa hidracija puca.

  const dndId = useId();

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

  // Images: buffered upload via the shared /api/upload endpoint (small, fast).
  async function handleImageFile(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", "image");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Greška pri slanju");
        return;
      }
      toast.success("Uspešno dodato");
      router.refresh();
    } catch {
      toast.error("Greška pri slanju");
    } finally {
      setUploading(false);
    }
  }

  // Video: streamed upload with real progress (XHR). Phases: uploading → (server
  // PROCESSING row takes over via realtime) | error (retry/dismiss).
  function startVideoUpload(file: File) {
    const controller = new AbortController();
    abortRef.current = controller;
    setUploadJob({ file, progress: 0, phase: "uploading" });

    uploadVideoWithProgress(file, {
      signal: controller.signal,
      onProgress: (percent) => setUploadJob((job) => (job ? { ...job, progress: percent } : job)),
    })
      .then(() => {
        setUploadJob(null);
        toast.success("Video se obrađuje — za duže snimke može potrajati nekoliko minuta.");
        router.refresh();
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          setUploadJob(null); // user canceled — silent
          return;
        }
        const message = err instanceof Error ? err.message : "Greška pri slanju";
        setUploadJob((job) => (job ? { ...job, phase: "error", error: message } : job));
      });
  }

  const cancelUpload = () => abortRef.current?.abort();
  const retryUpload = () => {
    if (uploadJob) startVideoUpload(uploadJob.file);
  };
  const dismissError = () => setUploadJob(null);

  const ordered = order
    .map((id) => items.find((i) => i.id === id))
    .filter((i): i is MediaItem => !!i);

  // A live video job occupies one slot conceptually, so it counts toward the cap.
  const jobActive = type === "video" && !!uploadJob;
  const busy = uploading || jobActive;
  const canUpload = items.length + (jobActive ? 1 : 0) < maxItems && !busy;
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
              startVideoUpload(file);
            }
          }
          e.target.value = "";
        }}
        disabled={!canUpload}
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
            handleImageFile(f);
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
          disabled={!canUpload}
          onClick={triggerUpload}
          title={!canUpload ? `Dostignut je limit od ${maxItems}` : undefined}
        >
          <Icon className="h-4 w-4 mr-2" />
          {busy ? "Slanje..." : label}
        </Button>
      </div>

      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={order} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {ordered.map((item) => (
              <SortableCard key={item.id} item={item} />
            ))}
            {jobActive && uploadJob && (
              <UploadingCard
                job={uploadJob}
                onCancel={cancelUpload}
                onRetry={retryUpload}
                onDismiss={dismissError}
              />
            )}
            {Array.from({
              length: Math.max(0, maxItems - ordered.length - (jobActive ? 1 : 0)),
            }).map((_, i) => (
              <EmptySlot
                key={`empty-${i}`}
                type={type}
                onClick={canUpload ? triggerUpload : undefined}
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
          Istaknuto
        </span>
      )}

      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute top-2 right-2 p-1 rounded bg-black/50 text-white opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
        aria-label="Prevuci za promenu redosleda"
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
            aria-label={item.featured ? "Ukloni isticanje" : "Istakni"}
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

function UploadingCard({
  job,
  onCancel,
  onRetry,
  onDismiss,
}: {
  job: UploadJob;
  onCancel: () => void;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="relative aspect-[9/16] rounded-xl border border-border bg-card overflow-hidden">
      {job.phase === "uploading" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-3">
          <button
            type="button"
            onClick={onCancel}
            className="absolute top-2 right-2 p-1.5 rounded bg-black/60 text-white hover:bg-black/80"
            aria-label="Otkaži slanje"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <CircularProgress value={job.progress} />
          <p className="text-xs text-muted-foreground">Slanje...</p>
        </div>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-destructive/10 p-3 text-center">
          <AlertCircle className="h-6 w-6 text-destructive" />
          <p className="text-xs text-destructive">{job.error ?? "Greška pri slanju"}</p>
          <div className="flex gap-2 mt-1">
            <Button type="button" size="sm" variant="outline" onClick={onRetry}>
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              Pokušaj ponovo
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={onDismiss}>
              Odbaci
            </Button>
          </div>
        </div>
      )}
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
  const label = type === "video" ? "Dodaj video" : "Dodaj sliku";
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
