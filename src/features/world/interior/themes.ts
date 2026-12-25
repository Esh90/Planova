import type { House } from "@/core/contracts";
import { type FacadeStyle, facadeStyle } from "../facade/facadeParts";
import type { Tint } from "../materials/palette";

/**
 * Decor colours for each house style: upholstery as sRGB tints, art and rug as CSS colours for the
 * canvas they are painted on. These are interior design choices, not brand colours.
 */
export interface InteriorTheme { sofa: Tint; chair: Tint; art: string[]; rug: { base: string; line: string } }

export const THEMES: Record<FacadeStyle, InteriorTheme> = {
  modern: {
    sofa: [0.07, 0.1, 0.24], chair: [0.88, 0.36, 0.1],
    art: ["hsl(22 78% 52%)", "hsl(215 55% 26%)", "hsl(42 70% 58%)", "hsl(18 45% 72%)", "hsl(30 30% 88%)"],
    rug: { base: "hsl(36 30% 88%)", line: "hsl(30 8% 38%)" },
  },
  "warm-minimal": {
    sofa: [0.72, 0.66, 0.56], chair: [0.42, 0.52, 0.38],
    art: ["hsl(95 18% 52%)", "hsl(16 50% 55%)", "hsl(38 40% 72%)", "hsl(70 20% 40%)", "hsl(40 30% 90%)"],
    rug: { base: "hsl(38 30% 86%)", line: "hsl(30 25% 55%)" },
  },
  classic: {
    sofa: [0.05, 0.26, 0.18], chair: [0.78, 0.56, 0.12],
    art: ["hsl(355 55% 35%)", "hsl(43 70% 52%)", "hsl(155 45% 25%)", "hsl(40 40% 88%)", "hsl(20 30% 30%)"],
    rug: { base: "hsl(40 40% 86%)", line: "hsl(350 45% 32%)" },
  },
  mediterranean: {
    sofa: [0.86, 0.82, 0.74], chair: [0.72, 0.32, 0.18],
    art: ["hsl(215 70% 40%)", "hsl(16 60% 50%)", "hsl(46 85% 60%)", "hsl(200 50% 70%)", "hsl(40 30% 94%)"],
    rug: { base: "hsl(40 30% 93%)", line: "hsl(215 55% 42%)" },
  },
  industrial: {
    sofa: [0.45, 0.24, 0.1], chair: [0.16, 0.16, 0.18],
    art: ["hsl(18 55% 40%)", "hsl(0 0% 12%)", "hsl(0 0% 60%)", "hsl(35 25% 85%)", "hsl(25 30% 25%)"],
    rug: { base: "hsl(0 0% 55%)", line: "hsl(0 0% 15%)" },
  },
  "contemporary-dark": {
    sofa: [0.14, 0.14, 0.16], chair: [0.82, 0.6, 0.12],
    art: ["hsl(44 80% 55%)", "hsl(0 0% 10%)", "hsl(0 0% 96%)", "hsl(0 0% 55%)", "hsl(30 20% 70%)"],
    rug: { base: "hsl(220 5% 22%)", line: "hsl(40 30% 85%)" },
  },
};

export const themeFor = (house: House): InteriorTheme => THEMES[facadeStyle(house)];
