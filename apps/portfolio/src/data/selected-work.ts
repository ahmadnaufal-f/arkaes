/** Explicit ordered editorial selection across case studies and projects. */
export const selectedWork = [
  { collection: "caseStudies", slug: "virtual-home", title: "SmartThings Virtual Home", summary: "I led the rewrite that let our mobile and Family Hub apps share about 87% of their code.", question: "What should we share?", answer: "We moved the simulation logic into a common core and kept controls specific to each device. The app became about 40% smaller.", visual: "virtual-home" },
  { collection: "caseStudies", slug: "find-ios", title: "SmartThings Find for iOS", summary: "I led a team of four bringing device tracking to iOS with Google Maps and Naver Maps.", question: "What if the map changes?", answer: "I put both providers behind the same Lit components. The rest of the interface could use one API for markers and map interactions.", visual: "find-ios" },
  { collection: "projects", slug: "oneux-lab-design-system", title: "OneUX Lab", summary: "I lead a team of 15+ engineers building a shared React design system for Samsung.", question: "Who decides how a button works?", answer: "I set conventions for component APIs, accessibility and releases so a team using a new component could predict how it would behave.", visual: "oneux-lab-design-system" },
] as const;
export type SelectedWorkItem = (typeof selectedWork)[number];
