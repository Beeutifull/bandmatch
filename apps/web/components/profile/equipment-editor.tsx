"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EQUIPMENT_CATEGORIES,
  type EquipmentItem,
  getCategoryIcon,
  getCategoryLabel,
} from "@/lib/equipment";

interface Props {
  items: EquipmentItem[];
  onChange: (items: EquipmentItem[]) => void;
}

export function EquipmentEditor({ items, onChange }: Props) {
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");

  function handleAdd() {
    if (!category || !description.trim()) return;
    onChange([...items, { category, description: description.trim() }]);
    setDescription("");
  }

  function handleRemove(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
        <div className="space-y-2">
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Kategorija" />
            </SelectTrigger>
            <SelectContent>
              {EQUIPMENT_CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.icon} {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Input
            placeholder="Brand / model (npr. Fender Stratocaster)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
        <Button
          type="button"
          onClick={handleAdd}
          disabled={!category || !description.trim()}
        >
          Dodaj
        </Button>
      </div>

      {items.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {items.map((item, i) => (
            <div
              key={i}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-secondary/50 px-3 py-2 text-sm"
            >
              <span>{getCategoryIcon(item.category)}</span>
              <span>
                <span className="font-medium">{getCategoryLabel(item.category)}:</span>{" "}
                {item.description}
              </span>
              <button
                type="button"
                onClick={() => handleRemove(i)}
                className="ml-1 text-muted-foreground hover:text-destructive cursor-pointer"
                aria-label="Ukloni"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
