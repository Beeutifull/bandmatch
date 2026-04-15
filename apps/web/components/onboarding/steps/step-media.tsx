"use client";

import Link from "next/link";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface StepMediaData {
  phone: string;
  websiteUrl: string;
  instagramHandle: string;
  youtubeUrl: string;
}

interface Props {
  defaultValues: Partial<StepMediaData>;
  errors?: Partial<Record<keyof StepMediaData, string>>;
  onChange: (data: StepMediaData) => void;
}

export function StepMedia({ defaultValues, errors, onChange }: Props) {
  const [phone, setPhone] = useState(defaultValues.phone ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(defaultValues.websiteUrl ?? "");
  const [instagramHandle, setInstagramHandle] = useState(defaultValues.instagramHandle ?? "");
  const [youtubeUrl, setYoutubeUrl] = useState(defaultValues.youtubeUrl ?? "");

  const emit = (next: Partial<StepMediaData>) => {
    const merged: StepMediaData = {
      phone,
      websiteUrl,
      instagramHandle,
      youtubeUrl,
      ...next,
    };
    onChange(merged);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Mediji i linkovi</h2>
        <p className="text-muted-foreground">
          Sve opciono — možeš preskočiti i popuniti kasnije.
        </p>
      </div>

      <div className="rounded-lg border bg-muted/40 p-4 text-sm">
        Video i slike možeš da dodaš posle na stranici{" "}
        <Link href="/profil/izmeni" className="underline">
          Izmeni profil
        </Link>
        .
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">Telefon</Label>
        <Input
          id="phone"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            emit({ phone: e.target.value });
          }}
          placeholder="+381 60 123 4567"
          aria-invalid={!!errors?.phone}
        />
        {errors?.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="instagram">Instagram</Label>
        <Input
          id="instagram"
          value={instagramHandle}
          onChange={(e) => {
            setInstagramHandle(e.target.value);
            emit({ instagramHandle: e.target.value });
          }}
          placeholder="@nadimak"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="youtube">YouTube URL</Label>
        <Input
          id="youtube"
          value={youtubeUrl}
          onChange={(e) => {
            setYoutubeUrl(e.target.value);
            emit({ youtubeUrl: e.target.value });
          }}
          placeholder="https://youtube.com/@kanal"
          aria-invalid={!!errors?.youtubeUrl}
        />
        {errors?.youtubeUrl && <p className="text-sm text-destructive">{errors.youtubeUrl}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="website">Website</Label>
        <Input
          id="website"
          value={websiteUrl}
          onChange={(e) => {
            setWebsiteUrl(e.target.value);
            emit({ websiteUrl: e.target.value });
          }}
          placeholder="https://..."
          aria-invalid={!!errors?.websiteUrl}
        />
        {errors?.websiteUrl && <p className="text-sm text-destructive">{errors.websiteUrl}</p>}
      </div>
    </div>
  );
}
