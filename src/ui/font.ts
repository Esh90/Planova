import { Instrument_Sans } from "next/font/google";

/** The one Planova typeface. Next.js serves it from our own site. */
const instrument = Instrument_Sans({ subsets: ["latin"], axes: ["wdth"], display: "swap" });

/** Put this on the outermost element of a page. */
export const PAGE_FONT = `${instrument.className} antialiased`;
