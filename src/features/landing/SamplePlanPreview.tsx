import { guestPrivacyFail, sampleHouse } from "@/core/fixtures";

const MARGIN = 0.3;
const privateRooms = new Set(guestPrivacyFail.evidence.roomIds);
const route = (guestPrivacyFail.evidence.path ?? []).map(([x, y]) => `${x},${sampleHouse.plot.depth - y}`).join(" ");

/** The sample floor plan with the guest's walk drawn on it. */
export function SamplePlanPreview() {
  const { width, depth } = sampleHouse.plot;
  return (
    <figure className="mx-auto w-full max-w-sm rounded-xl bg-sand-50 p-5 text-navy-900">
      <svg viewBox={`${-MARGIN} ${-MARGIN} ${width + MARGIN * 2} ${depth + MARGIN * 2}`} role="img"
        aria-label="Sample floor plan. The guest's walk to the washroom passes through the sister's bedroom." className="max-h-[26rem] w-full">
        {sampleHouse.rooms.map((room) => (
          <g key={room.id}>
            <rect x={room.x} y={depth - room.y - room.d} width={room.w} height={room.d} strokeWidth={0.1}
              className={privateRooms.has(room.id) ? "fill-problem/20 stroke-navy-500" : "fill-white stroke-navy-500"} />
            {room.d > 1 && (
              <text x={room.x + 0.2} y={depth - room.y - room.d + 0.5} fontSize={0.34} className="fill-navy-500">{room.label}</text>
            )}
          </g>
        ))}
        <polyline points={route} fill="none" strokeWidth={0.12} strokeDasharray="0.3 0.18" className="stroke-problem" />
      </svg>
      <figcaption className="mt-3 text-sm">
        <strong className="text-problem">Problem:</strong> {guestPrivacyFail.title.toLowerCase()} to reach the washroom.
      </figcaption>
    </figure>
  );
}
