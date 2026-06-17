"use client";

import Link from "next/link";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export interface StepMediaData {
  phone: string;
  websiteUrl: string;
  instagramHandle: string;
  youtubeUrl: string;
  tiktokHandle: string;
  phonePublic: boolean;
  websitePublic: boolean;
  instagramPublic: boolean;
  youtubePublic: boolean;
  tiktokPublic: boolean;
}

interface Props {
  defaultValues: Partial<StepMediaData>;
  errors?: Partial<Record<keyof StepMediaData, string>>;
  onChange: (data: StepMediaData) => void;
}

export function StepMedia({ defaultValues, errors, onChange }: Props) {
  const [data, setData] = useState<StepMediaData>({
    phone: defaultValues.phone ?? "",
    websiteUrl: defaultValues.websiteUrl ?? "",
    instagramHandle: defaultValues.instagramHandle ?? "",
    youtubeUrl: defaultValues.youtubeUrl ?? "",
    tiktokHandle: defaultValues.tiktokHandle ?? "",
    phonePublic: defaultValues.phonePublic ?? false,
    websitePublic: defaultValues.websitePublic ?? true,
    instagramPublic: defaultValues.instagramPublic ?? true,
    youtubePublic: defaultValues.youtubePublic ?? true,
    tiktokPublic: defaultValues.tiktokPublic ?? true,
  });

  const update = (patch: Partial<StepMediaData>) => {
    setData((prev) => {
      const next = { ...prev, ...patch };
      onChange(next);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Mediji i linkovi</h2>
        <p className="text-muted-foreground">
          Sve opciono — možeš preskočiti i popuniti kasnije. Prekidačem biraš šta je
          vidljivo drugim izvođačima na tvom profilu.
        </p>
      </div>

      <div className="rounded-lg border bg-muted/40 p-4 text-sm">
        Video i slike možeš da dodaš posle na stranici{" "}
        <Link href="/profil/izmeni" className="underline">
          Izmeni profil
        </Link>
        .
      </div>

      <ContactField
        id="phone"
        label="Telefon"
        placeholder="+381 60 123 4567"
        value={data.phone}
        onValueChange={(v) => update({ phone: v })}
        isPublic={data.phonePublic}
        onPublicChange={(v) => update({ phonePublic: v })}
        error={errors?.phone}
      />

      <ContactField
        id="instagram"
        label="Instagram"
        placeholder="@nadimak"
        value={data.instagramHandle}
        onValueChange={(v) => update({ instagramHandle: v })}
        isPublic={data.instagramPublic}
        onPublicChange={(v) => update({ instagramPublic: v })}
      />

      <ContactField
        id="tiktok"
        label="TikTok"
        placeholder="@nadimak"
        value={data.tiktokHandle}
        onValueChange={(v) => update({ tiktokHandle: v })}
        isPublic={data.tiktokPublic}
        onPublicChange={(v) => update({ tiktokPublic: v })}
      />

      <ContactField
        id="youtube"
        label="YouTube URL"
        placeholder="https://youtube.com/@kanal"
        value={data.youtubeUrl}
        onValueChange={(v) => update({ youtubeUrl: v })}
        isPublic={data.youtubePublic}
        onPublicChange={(v) => update({ youtubePublic: v })}
        error={errors?.youtubeUrl}
      />

      <ContactField
        id="website"
        label="Website"
        placeholder="https://..."
        value={data.websiteUrl}
        onValueChange={(v) => update({ websiteUrl: v })}
        isPublic={data.websitePublic}
        onPublicChange={(v) => update({ websitePublic: v })}
        error={errors?.websiteUrl}
      />
    </div>
  );
}

interface ContactFieldProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onValueChange: (v: string) => void;
  isPublic: boolean;
  onPublicChange: (v: boolean) => void;
  error?: string;
}

function ContactField({
  id,
  label,
  placeholder,
  value,
  onValueChange,
  isPublic,
  onPublicChange,
  error,
}: ContactFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={!!error}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <label
        htmlFor={`${id}-public`}
        className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none"
      >
        <Switch id={`${id}-public`} checked={isPublic} onCheckedChange={onPublicChange} />
        Vidljivo drugim izvođačima
      </label>
    </div>
  );
}
