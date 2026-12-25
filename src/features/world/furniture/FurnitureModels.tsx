import { useMemo } from "react";
import type { House } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";
import type { FurnitureItem, FurnitureKind } from "@/core/layout/furniture";
import { GROUND_FLOOR_LIFT, UPPER_FLOOR_LIFT } from "../constants";
import { themeFor } from "../interior/themes";
import { FURNITURE_MODELS, type FurnitureModel, fitScale, upholstered } from "./models";

/** Turn that points a model's front (+z) along the piece's facing. */
const YAW: Record<FurnitureItem["facing"], number> = { front: 0, back: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 };

interface Props {
  house: House;
  items: FurnitureItem[];
  models: Partial<Record<FurnitureKind, FurnitureModel>>;
  /** When the house is cut open from above, pieces on higher floors are hidden with their floor. */
  cutHeight: number | null;
}

/** Scanned furniture models, each scaled to fit its piece's footprint and turned to face the room. */
export function FurnitureModels({ house, items, models, cutHeight }: Props) {
  const theme = themeFor(house);
  const placed = useMemo(() => items.flatMap((item) => {
    const model = models[item.kind];
    const spec = FURNITURE_MODELS[item.kind];
    if (!model || !spec) return [];
    const tint = spec.upholster ? theme[spec.upholster.role] : null;
    const scale = fitScale(item, model);
    const level = item.floor * house.storeyHeight + (item.floor === 0 ? GROUND_FLOOR_LIFT : UPPER_FLOOR_LIFT);
    const position = planToWorld([item.x + item.w / 2, item.y + item.d / 2, level]);
    return [{ item, scene: upholstered(model, spec, tint), scale, position, model }];
  }), [items, models, house.storeyHeight, theme]);

  return (
    <group name="furniture-models">
      {placed.map(({ item, scene, scale, position, model }) => (
        <group key={item.id} position={position} rotation={[0, YAW[item.facing], 0]}
          visible={cutHeight === null || item.floor * house.storeyHeight < cutHeight}>
          <group scale={scale} position={[-model.centre.x * scale, (model.size.y / 2 - model.centre.y) * scale, -model.centre.z * scale]}>
            <primitive object={scene} />
          </group>
        </group>
      ))}
    </group>
  );
}
