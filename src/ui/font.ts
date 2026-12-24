import { Outfit } from "next/font/google";

/** The one Planova typeface. Next.js serves it from our own site. */
const outfit = Outfit({ subsets: ["latin"], display: "swap" });

/** Put this on the outermost element of a page. */
export const PAGE_FONT = `${outfit.className} antialiased`;
