/** A place is identified by its coordinates (the same key the forecast cache uses). */
export const placeKey = (p) => `${p.latitude},${p.longitude}`;

/** Most saved places we keep; saving another drops the oldest. */
export const MAX_FAVORITES = 6;

/** Short accessible label that tells two cities with the same name apart ("Paris, Texas"). */
export const placeLabel = (p) => (p.region ? `${p.name}, ${p.region.split(', ')[0]}` : p.name);
