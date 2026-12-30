/** How much light a color such as "#2f6fd6" gives off, from 0 for black to 1 for white, as in the rules for accessible pages. It also takes red, green and blue from 0 to 1. */
export const luminanceOf = (color) => {
  const [r, g, b] = (typeof color === "string" ? [1, 3, 5].map((k) => parseInt(color.slice(k, k + 2), 16) / 255) : color).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** How well one color can be told from the other, from 1 to 21. Words need 4.5. */
export const contrastOf = (a, b) => { const [low, high] = [luminanceOf(a), luminanceOf(b)].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05); };
/** How light people see a color, from 0 to 1. The tests ask for it, because the colors of a scale must only get lighter or only darker. */
export const lightnessOf = (color) => Math.cbrt(luminanceOf(color));
