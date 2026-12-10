import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Shape of content/papers/<slug>.json, written by scripts/build-papers.ts.

export type PaperSection = {
  id: string;
  /** null for unnumbered sections (\section*). */
  number: string | null;
  title: string;
  /** The section's content, without its heading. */
  html: string;
};

export type PaperReference = { key: string; number: number; html: string };

export type PaperDocument = {
  abstract: string;
  sections: PaperSection[];
  footnotes: string;
  references: PaperReference[];
};

export async function readPaperDocument(slug: string): Promise<PaperDocument> {
  const file = join(process.cwd(), "content/papers", `${slug}.json`);
  return JSON.parse(await readFile(file, "utf8"));
}
