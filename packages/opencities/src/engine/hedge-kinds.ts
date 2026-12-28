/** How the leaves of a kind look: their outline, how long they are in meters, and how wide for their length. */
type Leaf = { outline: "oval" | "lance" | "lobed" | "round" | "needle" | "scale"; long: number; wide: number };
export type HedgeKind = {
  leaf: Leaf;
  /** The colors of its leaves, which mix, and what shows between them: the dark inside and the wood. */
  colors: string[]; inside: string; wood: string;
  /** How much of the wood shows, from 0 to 1. */
  bare: number;
  /** How far the surface goes in and out, how long single shoots are, and how far they stand out of it, in meters. */
  rough: number; shoot: number; stray: number;
  /** How wide one plant is, in meters, and how deep the fold between two of them is. */
  plant: number; fold: number;
};
/**
 * What the hedges and bushes in `street-things.json` can be made of, in the order of their numbers there. Never move one, because the files count on the order.
 * The first five grow wild in the Münsterland. All look as in December, when beech keeps its brown leaves and hornbeam has lost most of them.
 */
export const HEDGES: Record<string, HedgeKind> = {
  /** Rotbuche */
  beech: { leaf: { outline: "oval", long: 0.066, wide: 0.6 }, colors: ["#7d563f", "#8c6244", "#68493a", "#9b7350", "#764f3c"], inside: "#2b1f1a", wood: "#5b4d44", bare: 0.25, rough: 0.05, shoot: 0.24, stray: 0.05, plant: 0.45, fold: 0.02 },
  /** Hainbuche */
  hornbeam: { leaf: { outline: "oval", long: 0.056, wide: 0.52 }, colors: ["#857350", "#77704a", "#957d55", "#6b6645", "#8a6c4c"], inside: "#2d291f", wood: "#675b4d", bare: 0.55, rough: 0.05, shoot: 0.26, stray: 0.07, plant: 0.4, fold: 0.02 },
  /** Liguster */
  privet: { leaf: { outline: "lance", long: 0.05, wide: 0.42 }, colors: ["#616b38", "#525d31", "#757a42", "#5f6037", "#6b6041"], inside: "#22231a", wood: "#64503f", bare: 0.2, rough: 0.05, shoot: 0.26, stray: 0.1, plant: 0.4, fold: 0.015 },
  /** Eibe */
  yew: { leaf: { outline: "needle", long: 0.024, wide: 0.13 }, colors: ["#3c4830", "#35412a", "#465236", "#303b28"], inside: "#171c13", wood: "#4f3b2f", bare: 0, rough: 0.02, shoot: 0.12, stray: 0.02, plant: 0.6, fold: 0.012 },
  /** Efeu, on a mat of wire */
  ivy: { leaf: { outline: "lobed", long: 0.062, wide: 0.95 }, colors: ["#48553a", "#3f4b34", "#566143", "#4b5038", "#5d6348"], inside: "#1c2118", wood: "#53483c", bare: 0.05, rough: 0.05, shoot: 0.22, stray: 0.06, plant: 0.7, fold: 0.02 },
  /** Buchs, and other bushes with small leaves that stay green */
  box: { leaf: { outline: "round", long: 0.02, wide: 0.6 }, colors: ["#586840", "#4d5d38", "#69774a", "#626f43"], inside: "#20281a", wood: "#5b5042", bare: 0, rough: 0.018, shoot: 0.1, stray: 0.018, plant: 0.35, fold: 0.01 },
  /** Lebensbaum */
  thuja: { leaf: { outline: "scale", long: 0.09, wide: 0.7 }, colors: ["#575f38", "#4c5533", "#636a40", "#5f5f3c"], inside: "#202418", wood: "#594738", bare: 0, rough: 0.03, shoot: 0.17, stray: 0.03, plant: 0.55, fold: 0.06 },
  /** Böschungsmyrte, a low honeysuckle that covers the islands in many streets */
  honeysuckle: { leaf: { outline: "lance", long: 0.03, wide: 0.46 }, colors: ["#7d8c45", "#6f7f3e", "#8d9a50", "#66753b"], inside: "#2a301b", wood: "#6d5b45", bare: 0.1, rough: 0.05, shoot: 0.2, stray: 0.09, plant: 0.4, fold: 0.03 },
};
