/** Metres in a foot and inches in a foot: families in Pakistan often think in feet. */
const METRES_PER_FOOT = 0.3048;
const INCHES_PER_FOOT = 12;

/** "4.25 m · 13 ft 11 in" for a length in metres. */
export function lengthLabel(metres: number): string {
  const totalInches = Math.round((metres / METRES_PER_FOOT) * INCHES_PER_FOOT);
  const feet = Math.floor(totalInches / INCHES_PER_FOOT);
  const inches = totalInches % INCHES_PER_FOOT;
  return `${metres.toFixed(2)} m · ${feet} ft ${inches} in`;
}
