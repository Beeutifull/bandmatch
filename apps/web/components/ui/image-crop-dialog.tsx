"use client";

import { useCallback, useEffect, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  file: File | null;
  aspect: number;
  cropShape?: "rect" | "round";
  title?: string;
  description?: string;
  /** Predaje se konačni kropovani File; veličina slika u pikselima output-a. */
  onCropped: (croppedFile: File) => void;
  outputWidth?: number;
  outputHeight?: number;
}

/**
 * Učita sliku iz File, napravi object URL i cleanup-uje kad se promeni.
 */
function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url;
}

async function getCroppedBlob(
  src: string,
  crop: Area,
  outWidth: number,
  outHeight: number,
  mime = "image/jpeg",
  quality = 0.92,
): Promise<Blob> {
  const image = new Image();
  image.src = src;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Greška pri učitavanju slike"));
  });

  const canvas = document.createElement("canvas");
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas nije dostupan");

  ctx.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    outWidth,
    outHeight,
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error("Canvas toBlob greška"));
        resolve(blob);
      },
      mime,
      quality,
    );
  });
}

export function ImageCropDialog({
  open,
  onOpenChange,
  file,
  aspect,
  cropShape = "rect",
  title = "Kadriraj sliku",
  description = "Prevuci i zumiraj da izabereš deo slike.",
  onCropped,
  outputWidth,
  outputHeight,
}: Props) {
  const src = useObjectUrl(file);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [pixelCrop, setPixelCrop] = useState<Area | null>(null);
  const [processing, setProcessing] = useState(false);

  // Reset kad se otvori sa novim fajlom
  useEffect(() => {
    if (open) {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setPixelCrop(null);
    }
  }, [open, file]);

  const onCropComplete = useCallback((_: Area, area: Area) => {
    setPixelCrop(area);
  }, []);

  async function handleConfirm() {
    if (!src || !pixelCrop || !file) return;
    setProcessing(true);
    try {
      // Default output dimensions: use crop dimensions but cap to reasonable sizes
      const defaultW = Math.round(pixelCrop.width);
      const defaultH = Math.round(pixelCrop.height);
      const outW = outputWidth ?? Math.min(defaultW, 2048);
      const outH = outputHeight ?? Math.round((outW / defaultW) * defaultH);

      const blob = await getCroppedBlob(src, pixelCrop, outW, outH);
      const ext = blob.type === "image/png" ? "png" : "jpg";
      const base = file.name.replace(/\.[^.]+$/, "");
      const croppedFile = new File([blob], `${base}-cropped.${ext}`, { type: blob.type });
      onCropped(croppedFile);
      onOpenChange(false);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="relative h-80 w-full rounded-md overflow-hidden bg-black">
          {src && (
            <Cropper
              image={src}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              cropShape={cropShape}
              showGrid={cropShape !== "round"}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          )}
        </div>

        <div className="space-y-2">
          <label className="text-xs text-muted-foreground">Zoom</label>
          <Slider
            value={[zoom]}
            min={1}
            max={4}
            step={0.01}
            onValueChange={(v) => setZoom(v[0] ?? 1)}
          />
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={processing}>
            Otkaži
          </Button>
          <Button onClick={handleConfirm} disabled={!pixelCrop || processing}>
            {processing ? "Obrađujem..." : "Sačuvaj"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
