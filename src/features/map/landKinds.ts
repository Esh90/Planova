/**
 * What OpenStreetMap says a piece of land is used for, in plain words and in broad groups for the map.
 * Shared by the live land check and by the Islamabad data build, so both judge land the same way.
 */
type Tags = Record<string, string | undefined>;

/** OpenStreetMap tags for land a family can't build a house on, and how to say each one. */
const KINDS: Record<string, Record<string, string>> = {
  leisure: {
    pitch: "sports ground", park: "park", playground: "playground", sports_centre: "sports centre", stadium: "stadium",
    track: "running track", golf_course: "golf course", swimming_pool: "swimming pool", garden: "public garden", nature_reserve: "nature reserve",
  },
  aeroway: { helipad: "helipad", aerodrome: "airfield", runway: "runway", apron: "airfield", taxiway: "airfield" },
  landuse: {
    recreation_ground: "recreation ground", cemetery: "graveyard", military: "military area", religious: "religious site",
    railway: "railway land", grass: "green belt", village_green: "public green", industrial: "industrial area",
    commercial: "commercial area", retail: "shopping area", forest: "forest", farmland: "farmland", orchard: "orchard",
    meadow: "meadow", reservoir: "water", basin: "water", education: "school or college grounds", institutional: "government land",
    construction: "construction site", landfill: "landfill",
  },
  amenity: {
    school: "school", university: "university campus", college: "college campus", hospital: "hospital", parking: "car park",
    place_of_worship: "mosque or place of worship", marketplace: "market", fuel: "petrol station", bus_station: "bus station",
    grave_yard: "graveyard", clinic: "clinic", police: "police station", kindergarten: "nursery school", library: "library",
  },
  natural: { water: "water", wood: "woodland", scrub: "scrubland", wetland: "wetland", grassland: "open grassland", sand: "riverbed" },
  military: { barracks: "military area", base: "military area", training_area: "military area" },
  office: { government: "government office", diplomatic: "embassy" },
};

/** What the land is, such as "park", when it is land a house can't go on; otherwise null. */
export function kindOf(tags: Tags): string | null {
  for (const [key, values] of Object.entries(KINDS)) {
    const value = tags[key];
    if (value && values[value]) return values[value];
  }
  return null;
}

export const isResidential = (tags: Tags): boolean => tags.landuse === "residential";

/** Broad groups of land use, for colouring the map. */
export const LAND_CATEGORIES = ["residential", "commercial", "industrial", "green", "public", "restricted", "water", "farm"] as const;
export type LandCategory = (typeof LAND_CATEGORIES)[number];

export const CATEGORY_NAMES: Record<LandCategory, string> = {
  residential: "Homes", commercial: "Shops and offices", industrial: "Industry", green: "Parks and green land",
  public: "Schools, hospitals, mosques", restricted: "Military, embassies, airfields", water: "Water and riverbeds", farm: "Farmland",
};

const GROUPS: Record<LandCategory, Partial<Record<string, string[]>>> = {
  residential: { landuse: ["residential"] },
  commercial: { landuse: ["commercial", "retail"], amenity: ["marketplace", "fuel"] },
  industrial: { landuse: ["industrial", "railway", "landfill"] },
  green: {
    leisure: ["park", "garden", "playground", "pitch", "sports_centre", "stadium", "track", "golf_course", "nature_reserve", "swimming_pool"],
    landuse: ["grass", "recreation_ground", "village_green", "forest", "meadow"], natural: ["wood", "scrub", "wetland", "grassland"],
  },
  public: {
    amenity: ["school", "university", "college", "hospital", "clinic", "place_of_worship", "grave_yard", "parking", "bus_station", "police", "kindergarten", "library"],
    landuse: ["cemetery", "religious", "education", "institutional"], office: ["government"],
  },
  restricted: { landuse: ["military"], military: ["barracks", "base", "training_area"], office: ["diplomatic"], aeroway: ["aerodrome", "helipad", "runway", "apron", "taxiway"] },
  water: { natural: ["water", "sand"], landuse: ["reservoir", "basin"], waterway: ["riverbank"] },
  farm: { landuse: ["farmland", "orchard", "farmyard"] },
};

/** The broad group a mapped area belongs to, or null when it is none of them. */
export function categoryOf(tags: Tags): LandCategory | null {
  for (const category of LAND_CATEGORIES) {
    for (const [key, values] of Object.entries(GROUPS[category])) {
      const value = tags[key];
      if (value && values?.includes(value)) return category;
    }
  }
  return null;
}
