// The two brand fonts, served from this project (no request to Google).
// DM Sans: everything people read. Space Grotesk: headings and figures.
// The "-ext" files hold extra characters such as ₦; browsers only download
// them when a page uses one. Both fonts are under the SIL Open Font License.
import localFont from "next/font/local";

const body = localFont({
  src: "./dm-sans-latin.woff2",
  variable: "--font-dm",
  weight: "100 1000",
  display: "swap",
  adjustFontFallback: "Arial",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});
const bodyExt = localFont({
  src: "./dm-sans-latin-ext.woff2",
  variable: "--font-dm-ext",
  weight: "100 1000",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+1E00-1E9F, U+20A0-20AB, U+20AD-20C4, U+2113" }],
});
const display = localFont({
  src: "./space-grotesk-latin.woff2",
  variable: "--font-grotesk",
  weight: "300 700",
  display: "swap",
  adjustFontFallback: "Arial",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
    },
  ],
});
const displayExt = localFont({
  src: "./space-grotesk-latin-ext.woff2",
  variable: "--font-grotesk-ext",
  weight: "300 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+1E00-1E9F, U+20A0-20AB, U+20AD-20C4, U+2113" }],
});

export const fontVariables = `${body.variable} ${bodyExt.variable} ${display.variable} ${displayExt.variable}`;
