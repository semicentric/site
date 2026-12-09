import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import PapersPage from "./page";

test("both papers link to their matching PDFs and the source repository", async () => {
  const markup = renderToStaticMarkup(<PapersPage />);
  const links = markup.match(/<a\b[^>]*>/g) ?? [];
  const sourceLinks = links.filter((link) =>
    link.includes('href="https://github.com/semicentric/papers"'),
  );
  assert.equal(sourceLinks.length, 2);
  assert.ok(sourceLinks.every((link) => !link.includes(" download=")));

  for (const slug of ["four-body-efimov", "mixed-dim-efimov"]) {
    const pdf = `/papers/${slug}.pdf`;
    assert.ok(links.some((link) => link.includes(`href="${pdf}"`)));
    const pdfContents = await readFile(
      new URL(`../../public${pdf}`, import.meta.url),
    );
    assert.equal(pdfContents.subarray(0, 5).toString(), "%PDF-");
  }
});
