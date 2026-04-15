"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { updateAvatar } from "@/actions/profile";
import { FileUpload } from "@/components/ui/file-upload";

interface Props {
  initialUrl: string | null | undefined;
}

export function AvatarEditor({ initialUrl }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div id="avatar" className="bg-card border border-border rounded-2xl p-6">
      <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">📸 Profilna slika</h2>
      <FileUpload
        type="avatar"
        preview={initialUrl || undefined}
        onUpload={(url) => {
          startTransition(async () => {
            try {
              await updateAvatar(url);
              toast.success("Profilna slika sačuvana");
              router.refresh();
            } catch {
              toast.error("Greška pri čuvanju profilne slike");
            }
          });
        }}
      />
      {isPending && <p className="text-xs text-muted-foreground mt-2">Čuvanje...</p>}
    </div>
  );
}
