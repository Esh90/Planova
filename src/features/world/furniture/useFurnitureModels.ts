import { useEffect, useState } from "react";
import type { FurnitureItem, FurnitureKind } from "@/core/layout/furniture";
import { FURNITURE_MODELS, type FurnitureModel, loadFurnitureModel } from "./models";

/** Scanned models for the kinds of furniture in the house, as each finishes loading. */
export function useFurnitureModels(items: FurnitureItem[]): Partial<Record<FurnitureKind, FurnitureModel>> {
  const [models, setModels] = useState<Partial<Record<FurnitureKind, FurnitureModel>>>({});
  const wanted = [...new Set(items.map((item) => item.kind))].filter((kind) => FURNITURE_MODELS[kind]).sort().join(",");

  useEffect(() => {
    let cancelled = false;
    for (const kind of wanted.split(",").filter(Boolean) as FurnitureKind[]) {
      loadFurnitureModel(FURNITURE_MODELS[kind]!).then((model) => {
        if (!cancelled && model) setModels((current) => ({ ...current, [kind]: model }));
      });
    }
    return () => { cancelled = true; };
  }, [wanted]);

  return models;
}
