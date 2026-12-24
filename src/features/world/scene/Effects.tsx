import { BrightnessContrast, EffectComposer, HueSaturation, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import type { Quality } from "./quality";

/** Contact shadow radius in metres: enough for corners and skirting, not so much that rooms go grey. */
const AO_RADIUS = 0.6;
const AO_FALLOFF = 0.4;
const AO_INTENSITY = 2.4;
/**
 * AgX keeps bright skies blue instead of burning them white, but it mutes colour, so a grade puts
 * back the saturation and contrast of an architectural render.
 */
const SATURATION = 0.24;
const CONTRAST = 0.14;

/** Ambient occlusion in corners, filmic tone mapping, then a light colour grade. Low quality skips the occlusion. */
export function Effects({ quality }: { quality: Quality }) {
  return (
    <EffectComposer multisampling={quality === "high" ? 4 : 0}>
      {quality === "low"
        ? (
          <>
            <ToneMapping mode={ToneMappingMode.AGX} />
            <HueSaturation saturation={SATURATION} />
          </>
        )
        : (
          <>
            <N8AO aoRadius={AO_RADIUS} distanceFalloff={AO_FALLOFF} intensity={AO_INTENSITY}
              quality={quality === "high" ? "medium" : "performance"} halfRes={quality !== "high"} />
            <ToneMapping mode={ToneMappingMode.AGX} />
            <BrightnessContrast contrast={CONTRAST} />
            <HueSaturation saturation={SATURATION} />
          </>
        )}
    </EffectComposer>
  );
}
