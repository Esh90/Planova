import type { House, Room } from "@/core/contracts";
import type { AvatarKind } from "../avatar/avatarAssets";

export type Role = "adult" | "elder" | "child";

/** Someone who lives in the house: who they are, how they look, and whose bedroom is theirs. */
export interface Member { id: string; name: string; role: Role; kind: AvatarKind; bedroomId: string | null; slot: number }

/** More figures than this make the house look like a party, and cost frame rate. */
const MAX_MEMBERS = 6;
const ELDER = /\b(dada|dadi|nana|nani|grand|elder|buzurg)/i;
const CHILD = /\b(sister|brother|son|daughter|kid|child|baby|beta|beti|boy|girl)/i;
const FEMALE = /\b(mother|mom|mum|ammi|amma|sister|daughter|dadi|nani|grandmother|wife|aunt|beti|girl|her)\b/i;
const MALE = /\b(father|dad|abbu|abba|brother|son|dada|nana|grandfather|husband|uncle|beta|boy|him)\b/i;

/** The people a bedroom belongs to, from its owner's name or failing that its label, as in "Sister's bedroom". */
function ownersOf(room: Room): string[] {
  const named = room.ownerName ?? /^(.+?)['’]s?\s+(bed)?room$/i.exec(room.label)?.[1] ?? null;
  if (!named || /^(upstairs|guest|master|spare|bedroom)/i.test(named)) return [];
  const text = /^parents?$/i.test(named.trim()) ? "Mother and Father" : named;
  return text.split(/\s+and\s+|\s*&\s*|,\s*/).map((name) => name.trim()).filter(Boolean);
}

function roleOf(name: string): Role {
  if (ELDER.test(name)) return "elder";
  return CHILD.test(name) ? "child" : "adult";
}

function kindOf(name: string, role: Role, slot: number): AvatarKind {
  const female = FEMALE.test(name) || (!MALE.test(name) && slot % 2 === 1);
  if (female) return "woman";
  if (role === "elder") return "elder-man";
  return role === "child" ? "man-2" : "man-1";
}

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** The family, read from whose bedrooms are whose; a couple in the first bedroom if nobody is named. */
export function familyOf(house: House): Member[] {
  const bedrooms = house.rooms.filter((room) => room.type === "bedroom");
  const named = bedrooms.flatMap((room) => ownersOf(room).map((name) => ({ name, bedroomId: room.id })));
  const people = named.length > 0 ? named : ["Mother", "Father"].map((name) => ({ name, bedroomId: bedrooms[0]?.id ?? null }));
  return people.slice(0, MAX_MEMBERS).map(({ name, bedroomId }, slot) => {
    const role = roleOf(name);
    return { id: `${slug(name)}-${slot}`, name, role, kind: kindOf(name, role, slot), bedroomId, slot };
  });
}
