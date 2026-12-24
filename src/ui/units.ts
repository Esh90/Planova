const METRES_PER_FOOT = 0.3048;
const INCHES_PER_FOOT = 12;

export const feetToMetres = (feet: number): number => feet * METRES_PER_FOOT;
export const metresToFeet = (metres: number): number => metres / METRES_PER_FOOT;

/** 3.6 becomes 11′10″. */
export function formatFeet(metres: number): string {
  const inches = Math.round(metresToFeet(metres) * INCHES_PER_FOOT);
  const rest = inches % INCHES_PER_FOOT;
  return `${Math.floor(inches / INCHES_PER_FOOT)}′${rest ? `${rest}″` : ""}`;
}

export const formatMetres = (metres: number): string => `${metres.toFixed(1)} m`;
