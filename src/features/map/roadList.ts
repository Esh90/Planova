import { z } from "zod";

const Position = z.tuple([z.number(), z.number()]);

/** The roads near the plot, from OpenStreetMap. Positions are longitude, latitude. */
/**
 * "minor" roads are lanes, service roads and dirt tracks: a plot must not stand on them, but a plot
 * faces a proper street, so they are left out when turning the plot.
 */
export const RoadList = z.array(z.object({
  name: z.string().nullable(), line: z.array(Position).min(2), minor: z.boolean().optional(),
  /** Half the road's width in metres, from its mapped width or lanes, or typical for its kind. */
  halfWidth: z.number().positive().optional(),
}));
export const majorRoads = (roads: z.infer<typeof RoadList>) => roads.filter(({ minor }) => !minor);
export type Road = z.infer<typeof RoadList>[number];
