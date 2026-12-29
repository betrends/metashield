// Real client recoveries shown on the home and reviews pages.
// Only add clients who have agreed to be named. `focus` and `zoom` crop the
// screenshot. Set `youtubeId` (from the video URL) once a client records one.
export type Recovery = {
  name: string;
  handle: string;
  quote: string;
  image: string;
  focus: string;
  zoom: number;
  youtubeId?: string;
};

export const recoveries: Recovery[] = [
  {
    name: "Dben Real Estate",
    handle: "@dben_estate",
    quote:
      "Our business Instagram account (9,200+ followers) was permanently disabled with no warning. BetheTrendsNG recovered it fully. We were told it was impossible — they made it happen.",
    image: "/images/reviews/dben-estate.jpg",
    focus: "50% 62%",
    zoom: 1.37,
  },
  {
    name: "Avivah Official",
    handle: "@avivah.official",
    quote:
      "Got the email from Instagram confirming my account was back. I had already given up after Meta rejected my appeal twice. These guys knew exactly what to do.",
    image: "/images/reviews/avivah-official.jpg",
    focus: "50% 34%",
    zoom: 1,
  },
  {
    name: "The Scent Home",
    handle: "@the_scent_home",
    quote:
      "Account disabled on July 4 and recovered same day. The process was smooth and the team kept me updated throughout. Highly recommend to any business that depends on Instagram.",
    image: "/images/reviews/scent-home.jpg",
    focus: "50% 62%",
    zoom: 1.37,
  },
];
