/** Numbers that look like chance, and are the same every time. */
export function chanceOf(seed: number): () => number { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** A seed for a text, such as a name. */
export const seedOf = (text: string) => [...text].reduce((n, sign) => (Math.imul(n, 31) + sign.charCodeAt(0)) >>> 0, 7);
