/** How light people see a color such as "#2f6fd6", from 0 for black to 1 for white. The tests ask for it, because the colors of a scale must only get lighter or only darker. */
export const lightnessOf = (hex) => {
  const [r, g, b] = [1, 3, 5].map((k) => { const c = parseInt(hex.slice(k, k + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return Math.cbrt(0.2126 * r + 0.7152 * g + 0.0722 * b);
};
