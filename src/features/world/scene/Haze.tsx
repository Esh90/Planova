import { useMemo } from "react";
import { Color, SRGBColorSpace } from "three";
import type { LightState } from "../daylight/daylight";
import { SKY_FILL } from "../materials/palette";

/** Haze starts this far away and hides everything past the far end, in metres, so the photo's edge never shows. */
const NEAR = 1500;
const FAR = 9000;
/** At night the haze darkens with the sky, keeping a little light so the horizon still reads. */
const NIGHT_SHARE = 0.12;

/** Distance haze in the colour of the sky, over satellite surroundings. */
export function Haze({ light }: { light: LightState }) {
  const colour = useMemo(() => {
    const [r, g, b] = SKY_FILL;
    const strength = NIGHT_SHARE + (1 - NIGHT_SHARE) * light.day;
    return new Color().setRGB(r * strength, g * strength, b * strength, SRGBColorSpace);
  }, [light.day]);
  return <fog attach="fog" args={[colour, NEAR, FAR]} />;
}
