import { EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import type { Quality } from "./quality";

/** Contact shadow radius in metres: enough for corners and skirting, not so much that rooms go grey. */
const AO_RADIUS = 0.6;
const AO_FALLOFF = 0.4;
const AO_INTENSITY = 2.4;

/** Ambient occlusion in corners, then AgX tone mapping. Low quality keeps only the tone mapping. */
export function Effects({ quality }: { quality: Quality }) {
  return (
    <EffectComposer multisampling={quality === "high" ? 4 : 0}>
      {quality === "low"
        ? <ToneMapping mode={ToneMappingMode.AGX} />
        : (
          <>
            <N8AO aoRadius={AO_RADIUS} distanceFalloff={AO_FALLOFF} intensity={AO_INTENSITY}
              quality={quality === "high" ? "medium" : "performance"} halfRes={quality !== "high"} />
            <ToneMapping mode={ToneMappingMode.AGX} />
          </>
        )}
    </EffectComposer>
  );
}
