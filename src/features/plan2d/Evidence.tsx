import type { TestResult } from "@/core/contracts";
import { classNames } from "@/ui";
import { type FlipY, toPoints } from "./drawing";

/** Someone walks the route again and again while its test is shown. */
const WALK_TIME = "4s";

/** What a family test found: the route a guest walks, or the lines a neighbour sees along. */
export function Evidence({ test, flip }: { test: TestResult; flip: FlipY }) {
  const failed = test.status === "fail";
  const { path, rays } = test.evidence;
  return (
    <g>
      {rays?.map(({ from, to, blocked }, index) => (
        <line key={index} x1={from[0]} y1={flip(from[1])} x2={to[0]} y2={flip(to[1])} strokeWidth={0.05}
          strokeDasharray={blocked ? "0.12 0.12" : undefined} className={blocked ? "stroke-navy-300" : "stroke-problem"} />
      ))}
      {path && <polyline points={toPoints(path, flip)} fill="none" strokeWidth={0.13} strokeLinejoin="round" strokeDasharray="0.3 0.16" className={failed ? "stroke-problem" : "stroke-fixed"} />}
      {path && (
        <circle r={0.2} strokeWidth={0.07} className={classNames("stroke-white motion-reduce:hidden", failed ? "fill-problem" : "fill-fixed")}>
          <animateMotion dur={WALK_TIME} repeatCount="indefinite" path={`M ${toPoints(path, flip).replaceAll(" ", " L ")}`} />
        </circle>
      )}
    </g>
  );
}
