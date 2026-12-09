import type { Metadata } from "next";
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
  summary: string;
  figure?: Diagram;
};

const papers: Paper[] = [
  {
    slug: "four-body-efimov",
    dimension: "3D",
    title:
      "Instability of the 3+1 fermionic system with point interactions below the three-body Efimov threshold",
    summary:
      "A computer-assisted proof of four-body collapse below the three-body threshold, plus an infinite tower of bound states in the hard-core model.",
    figure: "four-body",
  },
  {
    slug: "mixed-dim-efimov",
    dimension: "2D–3D",
    title:
      "A purely four-body Efimov effect for three fermions in a plane and a particle in three dimensions",
    summary:
      "The heavy fermions are confined to a plane. The paper finds the Efimov window numerically and proves the effect at one mass ratio in the hard-core model.",
    figure: "mixed-dimensional",
  },
];

export default function PapersPage() {
  return (
    <main className="papers-page px-6 sm:px-12">
      <div className="papers-content">
        <h1 className="sr-only">Papers</h1>

        <ul className="papers-list">
          {papers.map((paper) => {
            const linkContext = paper.dimension
              ? `${paper.dimension} paper`
              : paper.title;
            return (
              <li key={paper.slug}>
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
