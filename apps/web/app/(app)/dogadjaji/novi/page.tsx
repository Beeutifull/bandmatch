"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createEvent } from "@/actions/events";

const EVENT_TYPE_OPTIONS = [
  { value: "JAM_SESSION", label: "Jam Session" },
  { value: "REHEARSAL", label: "Proba" },
  { value: "GIG", label: "Svirka" },
  { value: "AUDITION", label: "Audicija" },
  { value: "WORKSHOP", label: "Radionica" },
] as const;

export default function NewEventPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [type, setType] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const data = {
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      type: type as "JAM_SESSION" | "REHEARSAL" | "GIG" | "AUDITION" | "WORKSHOP",
      city: formData.get("city") as string,
      venue: (formData.get("venue") as string) || undefined,
      startsAt: new Date(formData.get("startsAt") as string).toISOString(),
      endsAt: formData.get("endsAt")
        ? new Date(formData.get("endsAt") as string).toISOString()
        : undefined,
      maxAttendees: formData.get("maxAttendees")
        ? Number(formData.get("maxAttendees"))
        : undefined,
    };

    startTransition(async () => {
      const result = await createEvent(data);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Događaj je uspešno kreiran!");
        router.push("/dogadjaji");
      }
    });
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Kreiraj događaj</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Naziv</Label>
              <Input
                id="title"
                name="title"
                required
                minLength={3}
                maxLength={200}
                placeholder="Naziv događaja"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Opis</Label>
              <Textarea
                id="description"
                name="description"
                required
                minLength={10}
                maxLength={5000}
                placeholder="Opišite događaj..."
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label>Tip događaja</Label>
              <Select value={type} onValueChange={setType} required>
                <SelectTrigger>
                  <SelectValue placeholder="Izaberite tip" />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">Grad</Label>
                <Input
                  id="city"
                  name="city"
                  required
                  minLength={2}
                  placeholder="Npr. Beograd"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="venue">Mesto (opciono)</Label>
                <Input
                  id="venue"
                  name="venue"
                  placeholder="Npr. KC Grad"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startsAt">Početak</Label>
                <Input
                  id="startsAt"
                  name="startsAt"
                  type="datetime-local"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="endsAt">Kraj (opciono)</Label>
                <Input
                  id="endsAt"
                  name="endsAt"
                  type="datetime-local"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="maxAttendees">Maks. broj učesnika (opciono)</Label>
              <Input
                id="maxAttendees"
                name="maxAttendees"
                type="number"
                min={1}
                placeholder="Bez ograničenja"
              />
            </div>

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Kreiranje..." : "Kreiraj događaj"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
