export const FAMILY_TESTS = [
  {
    title: "Your guest",
    question: "Does a guest walk through a bedroom to reach the washroom?",
    method: "We follow the shortest walk through the doors on your floor plan.",
  },
  {
    title: "Your neighbour",
    question: "Can the house next door see into your bedroom?",
    method: "We draw sight lines from their windows, through yours, into the room.",
  },
  {
    title: "Your car",
    question: "Does your car fit in the porch with its doors open?",
    method: "We measure the porch against your car, with space for the driver to get out.",
  },
] as const;

export const STEPS = [
  { title: "Choose your plot", text: "Find it on the satellite map and turn it to face the road." },
  { title: "Describe your family", text: "Talk or type. Planova asks one short question at a time." },
  { title: "Approve the floor plan", text: "Check every room, with sizes in feet and metres." },
  { title: "Walk through the house", text: "See it in 3D between your neighbours, then test it for your family." },
] as const;

export const LIMITS = [
  "Planova makes concept plans, not construction drawings. Have a licensed engineer or architect check yours.",
  "It doesn't check who owns the land or your local building rules.",
  "Neighbour heights are estimated until you correct them.",
] as const;
