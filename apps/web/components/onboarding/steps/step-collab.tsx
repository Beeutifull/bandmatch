"use client";

import { useState } from "react";
import { EquipmentEditor } from "@/components/profile/equipment-editor";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { type EquipmentItem, parseEquipment, serializeEquipment } from "@/lib/equipment";

type LookingForValue = "BAND" | "JAM_SESSION" | "STUDIO_RECORDING" | "TEACHING" | "GIG" | "COLLABORATION";

const LOOKING_FOR_OPTIONS: { value: LookingForValue; label: string }[] = [
  { value: "BAND", label: "Bend (stalan)" },
  { value: "JAM_SESSION", label: "Jam / druženje" },
  { value: "STUDIO_RECORDING", label: "Studijsko snimanje" },
  { value: "TEACHING", label: "Podučavanje" },
  { value: "GIG", label: "Pojedinačne svirke" },
  { value: "COLLABORATION", label: "Saradnja na pesmi" },
];

const DAYS = [
  { value: 1, label: "Pon" },
  { value: 2, label: "Uto" },
  { value: 3, label: "Sre" },
  { value: 4, label: "Čet" },
  { value: 5, label: "Pet" },
  { value: 6, label: "Sub" },
  { value: 0, label: "Ned" },
];

export interface StepCollabData {
  lookingFor: LookingForValue[];
  availableDays: number[];
  equipment: string;
}

interface Props {
  defaultValues: Partial<StepCollabData>;
  errors?: Partial<Record<keyof StepCollabData, string>>;
  onChange: (data: StepCollabData) => void;
}

export function StepCollab({ defaultValues, errors, onChange }: Props) {
  const [lookingFor, setLookingFor] = useState<LookingForValue[]>(
    defaultValues.lookingFor ?? [],
  );
  const [availableDays, setAvailableDays] = useState<number[]>(defaultValues.availableDays ?? []);
  const [equipmentItems, setEquipmentItems] = useState<EquipmentItem[]>(() =>
    parseEquipment(defaultValues.equipment),
  );

  const emit = (next: Partial<StepCollabData>) => {
    const merged: StepCollabData = {
      lookingFor,
      availableDays,
      equipment: serializeEquipment(equipmentItems) ?? "",
      ...next,
    };
    onChange(merged);
  };

  const toggleLF = (v: LookingForValue) => {
    const next = lookingFor.includes(v) ? lookingFor.filter((x) => x !== v) : [...lookingFor, v];
    setLookingFor(next);
    emit({ lookingFor: next });
  };

  const toggleDay = (d: number) => {
    const next = availableDays.includes(d) ? availableDays.filter((x) => x !== d) : [...availableDays, d];
    setAvailableDays(next);
    emit({ availableDays: next });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Saradnja</h2>
        <p className="text-muted-foreground">Šta tražiš i kada si dostupan.</p>
      </div>

      <div className="space-y-2">
        <Label>
          Tražim <span className="text-destructive">*</span>
        </Label>
        <div className="flex flex-wrap gap-2">
          {LOOKING_FOR_OPTIONS.map((o) => {
            const on = lookingFor.includes(o.value);
            return (
              <Badge
                key={o.value}
                variant={on ? "default" : "secondary"}
                className={`cursor-pointer px-3 py-1.5 text-sm transition-all ${
                  on
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "bg-secondary/50 text-muted-foreground hover:bg-secondary border border-border"
                }`}
                onClick={() => toggleLF(o.value)}
              >
                {o.label}
              </Badge>
            );
          })}
        </div>
        {errors?.lookingFor && <p className="text-sm text-destructive">{errors.lookingFor}</p>}
      </div>

      <div className="space-y-2">
        <Label>Dostupni dani</Label>
        <p className="text-xs text-muted-foreground">Opciono — pomaže drugima da te lakše pronađu.</p>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => {
            const on = availableDays.includes(d.value);
            return (
              <Badge
                key={d.value}
                variant={on ? "default" : "secondary"}
                className={`cursor-pointer px-3 py-1.5 text-sm transition-all ${
                  on
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "bg-secondary/50 text-muted-foreground hover:bg-secondary border border-border"
                }`}
                onClick={() => toggleDay(d.value)}
              >
                {d.label}
              </Badge>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Oprema</Label>
        <p className="text-xs text-muted-foreground">Opciono — izaberi kategoriju i unesi brand/model.</p>
        <EquipmentEditor
          items={equipmentItems}
          onChange={(items) => {
            setEquipmentItems(items);
            emit({ equipment: serializeEquipment(items) ?? "" });
          }}
        />
      </div>
    </div>
  );
}
