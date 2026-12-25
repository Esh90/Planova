import type { House, RoomType } from "@/core/contracts";

/** Room colours from the brand palette: warm for private rooms, cool for shared ones, green outdoors. */
const FILL: Partial<Record<RoomType, string>> = {
  bedroom: "fill-sand-200", lounge: "fill-navy-100", guestLounge: "fill-navy-100", kitchen: "fill-sand-400",
  washroom: "fill-navy-50", hall: "fill-sand-50", yard: "fill-fixed/30", porch: "fill-navy-50", prayer: "fill-sand-100",
  store: "fill-navy-50", terrace: "fill-fixed/20", stairs: "fill-sand-50",
};

/** A small drawing of a plan's ground floor, street at the bottom, for choosing between layouts. */
export function PlanThumbnail({ house, className = "" }: { house: House; className?: string }) {
  const { width, depth } = house.plot;
  const rooms = house.rooms.filter((room) => room.floor === 0);
  return (
    <svg viewBox={`-0.2 -0.2 ${width + 0.4} ${depth + 0.4}`} className={className} role="img" aria-label={`Ground floor plan, ${rooms.length} spaces`}>
      {/* Plan y runs away from the street; the drawing puts the street at the bottom. */}
      <g transform={`translate(0 ${depth}) scale(1 -1)`}>
        <rect x={0} y={0} width={width} height={depth} className="fill-white stroke-navy-100" strokeWidth={0.08} />
        {rooms.map((room) => (
          <rect key={room.id} x={room.x} y={room.y} width={room.w} height={room.d}
            className={`${FILL[room.type] ?? "fill-navy-50"} stroke-navy-400`} strokeWidth={0.09} />
        ))}
      </g>
    </svg>
  );
}
