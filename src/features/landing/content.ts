export const LIMITS =
  "Planova makes concept plans, not construction drawings. It doesn't check land ownership or local building rules, " +
  "and neighbour heights are estimates.";

/** Real houses, photographed. They are not Planova results, and the page says so. */
export const PHOTO_CREDIT = "Photographs of real homes by Lissete Laverde on Unsplash, colour graded, not Planova results.";

export const QUESTIONS: { question: string; answer: string }[] = [
  {
    question: "Can I build straight from this plan?",
    answer: "No. Planova makes concept plans, not construction drawings. Have a licensed engineer or architect check yours before you build.",
  },
  {
    question: "Do I need to know how to draw?",
    answer: "No. You place your plot on the map and answer a few questions about your family, by voice or by typing. Planova draws the plan.",
  },
  {
    question: "How does Planova know my neighbours?",
    answer: "The building outlines come from OpenStreetMap. Their heights are often estimates, so you can tap a building and correct it.",
  },
  {
    question: "Does it check land ownership or building rules?",
    answer: "No. Planova doesn't know who owns the land or what your local authority allows. Please check both yourself.",
  },
  {
    question: "Can I change the plan later?",
    answer: "Yes. Say or type what you want to change. The checks run again on the new plan, and you can undo it.",
  },
  {
    question: "What happens to my voice?",
    answer: "It goes to Deepgram, which turns it into text, and the text goes to an AI provider for the reply. We don't store either on our own servers.",
  },
];

/** Set once the opening curtain has played, for this browser session, so it plays on a first visit only. */
export const INTRO_SEEN = "planova-intro-seen";
