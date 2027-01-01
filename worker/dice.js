/** A dice that always rolls the same for the same start, so nothing changes its look from one visit to the next */
export function dice(start) {
  let h = 2166136261;
  for (const c of String(start)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export const r1 = (n) => Number(n.toFixed(1));
