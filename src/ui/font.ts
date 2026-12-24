import { Hanken_Grotesk } from "next/font/google";

/** The one Planova typeface. Next.js serves it from our own site. */
const hanken = Hanken_Grotesk({ subsets: ["latin"], display: "swap" });

/** Put this on the outermost element of a page. */
export const PAGE_FONT = `${hanken.className} antialiased`;
