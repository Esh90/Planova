/** Render quality, chosen from the measured frame rate. Low turns off ambient occlusion. */
export type Quality = "high" | "medium" | "low";

const ORDER: Quality[] = ["low", "medium", "high"];

export const lowerQuality = (quality: Quality): Quality => ORDER[Math.max(0, ORDER.indexOf(quality) - 1)];

export const QUALITY_DPR: Record<Quality, [number, number]> = { high: [1, 2], medium: [1, 1.25], low: [1, 1] };
export const QUALITY_SHADOW_MAP: Record<Quality, number> = { high: 2048, medium: 1024, low: 512 };
