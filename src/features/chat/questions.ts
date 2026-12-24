import type { Brief } from "@/core/contracts";
import type { Topic } from "@/server/ai/protocol";

interface Question { text: string; replies: string[]; isKnown: (brief: Brief) => boolean }

/** Quick replies for each topic, and the question to ask if the AI stops before asking one. */
export const QUESTIONS: Record<Topic, Question> = {
  people: {
    text: "Who will live in the house?", isKnown: (brief) => brief.people.length > 0,
    replies: ["My parents, my sister and me", "My partner, two children and me", "My grandfather lives with us too"],
  },
  bedrooms: { text: "How many bedrooms do you need?", isKnown: (brief) => brief.bedrooms !== undefined, replies: ["2 bedrooms", "3 bedrooms", "4 bedrooms"] },
  washrooms: { text: "How many washrooms would you like?", isKnown: (brief) => brief.washrooms !== undefined, replies: ["1 washroom", "2 washrooms", "3 washrooms"] },
  cars: { text: "Which cars will you park at home?", isKnown: (brief) => brief.cars !== undefined, replies: ["One sedan", "One hatchback", "An SUV", "No car"] },
  guests: { text: "Do guests visit you often?", isKnown: (brief) => brief.guestsVisitOften !== undefined, replies: ["Yes, every week", "Sometimes", "Rarely"] },
  guestLounge: { text: "Would you like a separate guest lounge?", isKnown: (brief) => brief.separateGuestLounge !== undefined, replies: ["Yes, separate", "No, one shared lounge"] },
  floors: { text: "Would you like one floor or two?", isKnown: (brief) => brief.floors !== undefined, replies: ["One floor", "Two floors"] },
  kitchen: { text: "Should the kitchen be open or closed?", isKnown: (brief) => brief.kitchenStyle !== undefined, replies: ["Open kitchen", "Closed kitchen", "Main and prep kitchens"] },
  style: { text: "Which style do you like?", isKnown: (brief) => brief.style !== undefined, replies: ["Modern", "Warm and minimal", "Classic"] },
  ready: { text: "I have enough to start. Shall I draw your floor plan?", isKnown: () => false, replies: ["Draw it now"] },
};

const ORDER: Topic[] = ["people", "bedrooms", "washrooms", "cars", "guests", "floors", "ready"];

export const nextOpenTopic = (brief: Brief): Topic => ORDER.find((topic) => !QUESTIONS[topic].isKnown(brief)) ?? "ready";
