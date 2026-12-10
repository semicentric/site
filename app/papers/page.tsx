import type { Metadata } from "next";
import Link from "next/link";
import { PlateIn, TextIn } from "./PaperEntrance";
import PaperFigure from "./PaperFigure";
import { papers, SOURCE_URL } from "./papers";
import "./page.css";

const description = "Research papers and verification code from semicentric.";

export const metadata: Metadata = {
  title: "Papers | semicentric",
  description,
  alternates: { canonical: "/papers" },
  // The image itself comes from ./opengraph-image.tsx.
  openGraph: {
    title: "Semicentric Papers",
    description,
    url: "/papers",
    siteName: "semicentric",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Semicentric Papers",
    description,
  },
};

const paperDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

export default function PapersPage() {
  return (
    <main className="papers-page px-6 sm:px-12">
      <h1 className="sr-only">Papers</h1>

      <ul className="papers-list">
        {papers.map((paper, index) => {
          const pdf = `/papers/${paper.slug}.pdf`;
          const context = paper.dimension
            ? `${paper.dimension} paper`
            : paper.title;
          return (
            <li key={paper.slug}>
              <article
                className="papers-paper"
                aria-labelledby={paper.slug}
                data-figure-hover
              >
                <Link
                  className="papers-title-link"
                  href={`/papers/${paper.slug}`}
                >
                  {paper.figure && (
                    <PlateIn index={index}>
                      <PaperFigure diagram={paper.figure} />
                    </PlateIn>
                  )}
                  <TextIn index={index}>
                    <h2 className="papers-heading font-display" id={paper.slug}>
                      {paper.title}
                    </h2>
                  </TextIn>
                </Link>
                <TextIn index={index} className="papers-copy">
                  <p className="papers-summary">{paper.summary}</p>
                  <div className="papers-actions">
                    <a href={pdf} aria-label={`Read PDF, ${context}`}>
                      Read PDF <span aria-hidden="true">↗</span>
                    </a>
                    <a
                      href={SOURCE_URL}
                      aria-label={`Source code repository, ${context}`}
                    >
                      Source <span aria-hidden="true">↗</span>
                    </a>
                    <time className="papers-date" dateTime={paper.date}>
                      {paperDate.format(new Date(paper.date))}
                    </time>
                  </div>
                </TextIn>
              </article>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
