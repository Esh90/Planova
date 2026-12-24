import { z } from "zod";

const Position = z.tuple([z.number(), z.number()]);

/** The roads near the plot, from OpenStreetMap. Positions are longitude, latitude. */
export const RoadList = z.array(z.object({ name: z.string().nullable(), line: z.array(Position).min(2) }));
export type Road = z.infer<typeof RoadList>[number];
