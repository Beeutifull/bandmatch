"use client";

import { useState, useRef } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface FileUploadProps {
  type: "avatar" | "audio" | "video" | "image";
  onUpload: (url: string, fileName: string) => void;
  accept?: string;
  label?: string;
  className?: string;
  preview?: string;
}

const ACCEPT_MAP: Record<string, string> = {
  avatar: "image/jpeg,image/png,image/webp",
  audio: "audio/mpeg,audio/wav,audio/ogg,audio/mp4",
  video: "video/mp4,video/webm",
  image: "image/jpeg,image/png,image/webp,image/gif",
};

const LABEL_MAP: Record<string, string> = {
  avatar: "Profilna slika",
  audio: "Audio snimak",
  video: "Video snimak",
  image: "Slika",
};

export function FileUpload({ type, onUpload, accept, label, className, preview }: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(preview || null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Greška pri uploadu");
        setUploading(false);
        return;
      }

      if (type === "avatar" || type === "image") {
        setPreviewUrl(data.url);
      }

      onUpload(data.url, data.fileName);
      toast.success("Fajl uspešno uploadovan");
    } catch {
      toast.error("Greška pri uploadu");
    } finally {
      setUploading(false);
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        accept={accept || ACCEPT_MAP[type]}
        onChange={handleChange}
        className="hidden"
      />

      {previewUrl && (type === "avatar" || type === "image") ? (
        <div className="relative inline-block">
          <img
            src={previewUrl}
            alt="Preview"
            className={`object-cover border-2 border-border ${type === "avatar" ? "w-24 h-24 rounded-full" : "w-full max-w-xs rounded-xl"}`}
          />
          <button
            type="button"
            onClick={() => {
              setPreviewUrl(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="absolute -top-2 -right-2 w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center text-xs"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          disabled={uploading}
          className="w-full border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/40 transition-colors disabled:opacity-50"
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Upload u toku...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-8 w-8 text-muted-foreground" />
              <span className="text-sm font-medium">{label || LABEL_MAP[type]}</span>
              <span className="text-xs text-muted-foreground">
                Klikni ili prevuci fajl ovde
              </span>
            </div>
          )}
        </button>
      )}
    </div>
  );
}
