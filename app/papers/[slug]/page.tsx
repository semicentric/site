import "katex/dist/katex.min.css";
import type { Metadata } from "next";
import { Source_Serif_4 } from "next/font/google";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readPaperDocument } from "../document";
import { PlateIn, TextIn } from "../PaperEntrance";
import PaperFigure from "../PaperFigure";
import { papers, SOURCE_URL } from "../papers";
import "../page.css";
import {
  Contents,
  Previews,
  SectionBreak,
  SectionHeading,
} from "./ReaderMotion";
import "./reader.css";

// The reading face. It also sets the letters and digits inside the maths
// (see reader.css), so formulas read as part of the sentence around them.
const serif = Source_Serif_4({
  variable: "--font-serif",
  subsets: ["latin", "greek"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return papers.map((paper) => ({ slug: paper.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const paper = papers.find((entry) => entry.slug === slug);
  if (!paper) return {};
  return {
    title: `${paper.title} | semicentric`,
    description: paper.summary,
    alternates: { canonical: `/papers/${slug}` },
    openGraph: {
      title: paper.title,
      description: paper.summary,
      url: `/papers/${slug}`,
      siteName: "semicentric",
      type: "article",
      publishedTime: paper.date,
    },
    twitter: {
      card: "summary_large_image",
      title: paper.title,
      description: paper.summary,
    },
  };
}

const paperDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

export default async function PaperReader({ params }: Props) {
  const { slug } = await params;
  const index = papers.findIndex((entry) => entry.slug === slug);
  const paper = papers[index];
  if (!paper) notFound();
  const doc = await readPaperDocument(slug);
  const pdf = `/papers/${slug}.pdf`;
  const next = papers[(index + 1) % papers.length];
  const entries = [
    ...doc.sections.map(({ id, number, title }) => ({ id, number, title })),
    { id: "references", number: null, title: "References" },
  ];
  const references = Object.fromEntries(
    doc.references.map((reference) => [reference.key, reference.html]),
  );

  return (
    <main
      className={`paper-reader papers-page px-6 sm:px-12 ${serif.variable}`}
    >
      <div className="paper-layout">
        <aside className="paper-rail">
          <TextIn index={2}>
            <Contents entries={entries} />
          </TextIn>
        </aside>

        <article className="paper-main">
          <header className="paper-hero" data-figure-hover>
            {paper.figure && (
              <PlateIn index={0}>
                <PaperFigure diagram={paper.figure} />
              </PlateIn>
            )}
            <TextIn index={0}>
              <h1 className="paper-title font-display">{paper.title}</h1>
            </TextIn>
            <TextIn index={0} className="papers-copy">
              <div className="papers-actions">
                <a href={pdf}>
                  Read PDF <span aria-hidden="true">↗</span>
                </a>
                <a href={SOURCE_URL}>
                  Source <span aria-hidden="true">↗</span>
                </a>
                <time className="papers-date" dateTime={paper.date}>
                  {paperDate.format(new Date(paper.date))}
                </time>
              </div>
            </TextIn>
          </header>

          <TextIn index={1}>
            <section className="paper-abstract" aria-labelledby="abstract">
              <h2 id="abstract" className="paper-kicker">
                abstract
              </h2>
              <p
                className="paper-prose"
                dangerouslySetInnerHTML={{ __html: doc.abstract }}
              />
            </section>
          </TextIn>

          <TextIn index={2} className="paper-contents-inline">
            <Contents entries={entries} />
          </TextIn>

          <div className="paper-body">
            {doc.sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="paper-section"
              >
                <SectionBreak
                  label={section.number ? `§${section.number}` : "§"}
                />
                <SectionHeading number={section.number} title={section.title} />
                <div
                  className="paper-prose"
                  dangerouslySetInnerHTML={{ __html: section.html }}
                />
              </section>
            ))}

            <section
              id="references"
              className="paper-section"
              aria-labelledby="references-title"
            >
              <SectionBreak label="§" />
              <h2
                id="references-title"
                className="paper-section-title font-display"
              >
                References
              </h2>
              <ol className="paper-refs paper-prose">
                {doc.references.map((reference) => (
                  <li key={reference.key} id={`ref-${reference.key}`}>
                    <span className="paper-ref-number">
                      [{reference.number}]
                    </span>
                    <span
                      dangerouslySetInnerHTML={{ __html: reference.html }}
                    />
                  </li>
                ))}
              </ol>
              {doc.footnotes && (
                <div
                  className="paper-notes paper-prose"
                  dangerouslySetInnerHTML={{ __html: doc.footnotes }}
                />
              )}
            </section>
          </div>

          <footer className="paper-footer">
            <Link href="/papers">← All papers</Link>
            {next.slug !== slug && (
              <Link href={`/papers/${next.slug}`} className="paper-next">
                <span className="paper-kicker">next</span>
                <span className="font-display">{next.title}</span>
              </Link>
            )}
          </footer>
        </article>
      </div>
      <Previews references={references} />
    </main>
  );
}
