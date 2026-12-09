import type { Diagram } from "./figures";

export type Paper = {
  slug: string;
  dimension?: string;
  title: string;
  date: string;
  summary: string;
  figure?: Diagram;
};

export const papers: Paper[] = [
  {
    slug: "four-body-efimov",
    dimension: "3D",
    title:
      "Instability of the 3+1 fermionic system with point interactions below the three-body Efimov threshold",
    date: "2026-12-08",
    summary:
      "A computer-assisted proof of four-body collapse below the three-body threshold, plus an infinite tower of bound states in the hard-core model.",
    figure: "four-body",
  },
  {
    slug: "mixed-dim-efimov",
    dimension: "2D–3D",
    title:
      "A purely four-body Efimov effect for three fermions in a plane and a particle in three dimensions",
    date: "2026-12-08",
    summary:
      "A numerical map of the mixed-dimensional Efimov window, with a proof of the four-body effect at one mass ratio in the hard-core model.",
    figure: "mixed-dimensional",
  },
];

export const SOURCE_URL = "https://github.com/semicentric/papers";
