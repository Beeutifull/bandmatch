/**
 * Great-circle distance (km) between two lat/lon points.
 * Uses the haversine formula.
 */
export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius (km)
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Pravougaonik oko tačke koji sigurno sadrži krug od `km` kilometara.
 * Služi kao SQL predfilter, a tačna udaljenost se zatim računa haversine-om.
 */
export function boundingBox(lat: number, lon: number, km: number) {
  const dLat = km / 111;
  const dLon = km / (111 * Math.max(Math.cos((lat * Math.PI) / 180), 0.01));
  return {
    latitude: { gte: lat - dLat, lte: lat + dLat },
    longitude: { gte: lon - dLon, lte: lon + dLon },
  };
}

/** Gornja granica redova za geo pretragu (filtrira se u JS-u posle SQL-a). */
export const GEO_SEARCH_MAX_ROWS = 1000;
