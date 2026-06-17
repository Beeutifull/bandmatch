export interface EquipmentItem {
  category: string;
  description: string;
}

export const EQUIPMENT_CATEGORIES = [
  { value: "GUITAR", label: "Gitara" },
  { value: "BASS", label: "Bas gitara" },
  { value: "AMP", label: "Pojačalo" },
  { value: "DRUMS", label: "Bubnjevi" },
  { value: "KEYS", label: "Klavijatura" },
  { value: "MIC", label: "Mikrofon" },
  { value: "EFFECTS", label: "Efekti / Pedale" },
  { value: "PA", label: "PA / Ozvučenje" },
  { value: "OTHER", label: "Ostalo" },
] as const;

export function getCategoryLabel(value: string): string {
  return EQUIPMENT_CATEGORIES.find((c) => c.value === value)?.label ?? value;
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
