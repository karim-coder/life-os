import type { CSSProperties } from "react";
import type { DomainKey } from "./constants";

// Bolder relatives of the app's domain colours, for the public pages.
// [hue, lightness, chroma] in OKLCH. `.flood` in globals.css turns them into a
// background with readable ink on it, in both themes.
const COLORS: Record<DomainKey, [number, number, number]> = {
  time_action: [82, 0.86, 0.165],
  network: [212, 0.83, 0.115],
  admin: [120, 0.88, 0.17],
  growth: [256, 0.78, 0.115],
  wealth: [156, 0.84, 0.15],
  creativity: [350, 0.81, 0.12],
  health: [30, 0.78, 0.14],
  mind_soul: [293, 0.77, 0.12],
};

export function hue(key: DomainKey): CSSProperties {
  const [h, l, c] = COLORS[key];
  return { "--h": h, "--l": l, "--c": c } as CSSProperties;
}
