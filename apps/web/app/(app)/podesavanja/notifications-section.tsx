"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { updateNotificationPreferences } from "@/actions/settings";

interface Props {
  initialValue: boolean;
}

export function NotificationsSection({ initialValue }: Props) {
  const [enabled, setEnabled] = useState(initialValue);
  const [isPending, startTransition] = useTransition();

  function handleToggle(checked: boolean) {
    setEnabled(checked);  // optimistic
    startTransition(async () => {
      const result = await updateNotificationPreferences(checked);
      if ("error" in result) {
        setEnabled(!checked);  // rollback
        toast.error(result.error);
      } else {
        toast.success(
          checked ? "Email notifikacije uključene" : "Email notifikacije isključene",
        );
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notifikacije</CardTitle>
        <CardDescription>
          Upravljaj kako te obaveštavamo o aktivnosti na platformi.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="email-notifications">Email notifikacije</Label>
            <p className="text-sm text-muted-foreground">
              Primaj email za nove poruke i match-ove. Security emailovi (verifikacija,
              reset lozinke) se i dalje šalju.
            </p>
          </div>
          <Switch
            id="email-notifications"
            checked={enabled}
            onCheckedChange={handleToggle}
            disabled={isPending}
          />
        </div>
      </CardContent>
    </Card>
  );
}
