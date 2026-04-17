export interface EquipmentItem {
  category: string;
  description: string;
}

export const EQUIPMENT_CATEGORIES = [
  { value: "GUITAR", label: "Gitara", icon: "🎸" },
  { value: "BASS", label: "Bas gitara", icon: "🎸" },
  { value: "AMP", label: "Pojačalo", icon: "🔊" },
  { value: "DRUMS", label: "Bubnjevi", icon: "🥁" },
  { value: "KEYS", label: "Klavijatura", icon: "🎹" },
  { value: "MIC", label: "Mikrofon", icon: "🎤" },
  { value: "EFFECTS", label: "Efekti / Pedale", icon: "🎛️" },
  { value: "PA", label: "PA / Ozvučenje", icon: "📢" },
  { value: "OTHER", label: "Ostalo", icon: "📦" },
] as const;

export function getCategoryLabel(value: string): string {
  return EQUIPMENT_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

export function getCategoryIcon(value: string): string {
  return EQUIPMENT_CATEGORIES.find((c) => c.value === value)?.icon ?? "📦";
}

/** Parse equipment JSON string → items. Handles legacy plain text gracefully. */
export function parseEquipment(raw: string | null | undefined): EquipmentItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch {
    // Legacy plain text — convert to single "OTHER" entry
    if (raw.trim()) {
      return [{ category: "OTHER", description: raw.trim() }];
    }
    return [];
  }
}

/** Serialize items → JSON string for DB storage. Returns undefined if empty. */
export function serializeEquipment(items: EquipmentItem[]): string | undefined {
  if (items.length === 0) return undefined;
  return JSON.stringify(items);
}
