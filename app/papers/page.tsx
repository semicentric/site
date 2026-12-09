import type { Metadata } from "next";
import type { CSSProperties } from "react";
import {
  ARROW_ENTRANCE_S,
  CARD_ENTRANCE,
  CARD_TEXT_DELAY,
  cardEntranceDelay,
  CSS_EASE,
  TEXT_BLUR,
  TEXT_ENTRANCE,
} from "../../components/entrance";
import PaperFigure, { type Diagram } from "./PaperFigure";

export const metadata: Metadata = {
  title: "Papers | semicentric",
  description: "Research papers and verification code from semicentric.",
  alternates: { canonical: "/papers" },
  openGraph: { url: "/papers", siteName: "semicentric", type: "website" },
};

type Paper = {
  slug: string;
  dimension?: string;
  title: string;
  date: string;
  summary: string;
  figure?: Diagram;
};

const papers: Paper[] = [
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

const paperDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

const paperMotion = {
  "--papers-ease": CSS_EASE,
  "--papers-plate-duration": `${CARD_ENTRANCE.duration}s`,
  "--papers-copy-duration": `${TEXT_ENTRANCE.duration}s`,
  "--papers-copy-offset": `${CARD_TEXT_DELAY}s`,
  "--papers-arrow-duration": `${ARROW_ENTRANCE_S}s`,
  "--papers-blur": TEXT_BLUR,
} as CSSProperties;

export default function PapersPage() {
  return (
    <main className="papers-page px-6 sm:px-12" style={paperMotion}>
      <div className="papers-content">
        <h1 className="sr-only">Papers</h1>

        <ul className="papers-list">
          {papers.map((paper, index) => {
            const linkContext = paper.dimension
              ? `${paper.dimension} paper`
              : paper.title;
            return (
              <li
                key={paper.slug}
                style={
                  {
                    "--papers-delay": `${cardEntranceDelay(index)}s`,
                  } as CSSProperties
                }
              >
                <article className="papers-paper" aria-labelledby={paper.slug}>
                  <a
                    className="papers-title-link"
                    href={`/papers/${paper.slug}.pdf`}
                    aria-labelledby={paper.slug}
                  >
                    {paper.figure && <PaperFigure diagram={paper.figure} />}
                    <h2 className="papers-heading font-display" id={paper.slug}>
                      {paper.title}
                    </h2>
                  </a>
                  <p className="papers-summary">{paper.summary}</p>
                  <div className="papers-actions">
                    <a
                      href={`/papers/${paper.slug}.pdf`}
                      aria-label={`Read PDF, ${linkContext}`}
                    >
                      Read PDF <span aria-hidden="true">↗</span>
                    </a>
                    <a
                      href="https://github.com/semicentric/papers"
                      aria-label={`Source code repository, ${linkContext}`}
                    >
                      Source <span aria-hidden="true">↗</span>
                    </a>
                    <time className="papers-date" dateTime={paper.date}>
                      {paperDate.format(new Date(paper.date))}
                    </time>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
