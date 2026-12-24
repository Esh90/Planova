export const STEPS = [
  { title: "Choose your plot", text: "Find it on the satellite map, set its size and turn it to face the road. The buildings around it appear too." },
  { title: "Describe your family", text: "Talk or type. Planova asks one short question at a time, and shows what it has understood." },
  { title: "Approve the floor plan", text: "Check every room, with sizes in feet and metres. Go back and change an answer whenever you like." },
  { title: "Walk through the house", text: "See it in 3D between your neighbours, run the tests and apply the fixes you agree with." },
] as const;

export const LIMITS = [
  "Planova makes concept plans, not construction drawings. Have a licensed engineer or architect check yours.",
  "It doesn't check who owns the land or your local building rules.",
  "Neighbour heights are estimated until you correct them.",
] as const;
