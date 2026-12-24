export const STEPS = [
  { id: "plot", title: "Place it", text: "Put your plot on the satellite map. Your real neighbours appear around it.", picture: "The Planova map: a plot on a satellite picture with the buildings around it" },
  { id: "family", title: "Talk about your family", text: "Say who lives with you and how you live. Planova turns it into a brief.", picture: "The Planova conversation, with the family's needs listed beside it" },
  { id: "plan", title: "Get a plan that works", text: "Every room is checked for privacy, parking and light before you build.", picture: "A Planova floor plan with room names and sizes" },
] as const;

export const LIMITS =
  "Planova makes concept plans, not construction drawings. Have a licensed engineer or architect check yours. " +
  "It doesn't check land ownership or local building rules, and neighbour heights are estimates.";
