"use client";

import { Image as ImageIcon, Video } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface Props {
  type: "video" | "image";
  disabled?: boolean;
  disabledReason?: string;
}

export function MediaUploadButton({ type, disabled, disabledReason }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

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
      toast.error("Greška pri uploadu fajla.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const accept =
    type === "video"
      ? "video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.mkv,.avi"
      : // Bez HEIC/HEIF — browser ih ne renderuje u kropere; iOS sam konvertuje u JPEG.
        "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

  const Icon = type === "video" ? Video : ImageIcon;
  const label = type === "video" ? "Dodaj video" : "Dodaj sliku";

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
        disabled={disabled || uploading}
      />
      <Button
        type="button"
        variant="outline"
        disabled={disabled || uploading}
        onClick={() => inputRef.current?.click()}
        title={disabled ? disabledReason : undefined}
      >
        <Icon className="h-4 w-4 mr-2" />
        {uploading ? "Uploadovanje..." : label}
      </Button>
    </>
  );
}
