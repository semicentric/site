// Builds the in-site reader from each paper's LaTeX source.
//
//   bun run papers
//
// Reads content/papers/<slug>.tex (copied from github.com/semicentric/papers)
// and writes content/papers/<slug>.json, which app/papers/[slug] renders.
// Needs pandoc on the machine that runs it; the output is committed, so the
// site build itself needs neither pandoc nor client-side maths.
//
// pandoc does the prose. Everything it gets wrong for amsart is done here
// first: display maths is pulled out and numbered the way LaTeX numbers it,
// sections and theorem-like environments are numbered per section, and every
// \ref, \eqref and \cite becomes a link with its final number. All maths is
// then typeset with KaTeX at build time.

import katex from "katex";
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PaperDocument } from "../app/papers/document";
import { papers } from "../app/papers/papers";

const dir = join(process.cwd(), "content/papers");
const THEOREMS = [
  "theorem",
  "proposition",
  "lemma",
  "corollary",
  "definition",
  "remark",
];

/** Index just past the brace group that opens at `open`. */
function closeBrace(src: string, open: number) {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === "\\") {
      i++;
      continue;
    }
    if (src[i] === "{") depth++;
    else if (src[i] === "}" && --depth === 0) return i + 1;
  }
  throw new Error(`Unbalanced brace at ${open}`);
}

/** Removes every `\name[opt]{arg}...` (with `args` brace groups). */
function dropCommand(src: string, name: string, args = 1) {
  const pattern = new RegExp(`\\\\${name}(?![a-zA-Z])`, "g");
  let out = "";
  let last = 0;
  for (const match of src.matchAll(pattern)) {
    if (match.index < last) continue;
    let end = match.index + match[0].length;
    while (/\s/.test(src[end] ?? "")) end++;
    if (src[end] === "[") end = src.indexOf("]", end) + 1;
    for (let n = 0; n < args; n++) {
      while (/\s/.test(src[end] ?? "")) end++;
      if (src[end] === "{") end = closeBrace(src, end);
    }
    out += src.slice(last, match.index);
    last = end;
  }
  return out + src.slice(last);
}

function environment(src: string, name: string) {
  const start = src.indexOf(`\\begin{${name}}`);
  if (start < 0) return { inner: "", rest: src };
  const close = `\\end{${name}}`;
  const end = src.indexOf(close, start);
  return {
    inner: src.slice(start + `\\begin{${name}}`.length, end),
    rest: src.slice(0, start) + src.slice(end + close.length),
  };
}

function macros(preamble: string) {
  const found: Record<string, string> = {};
  for (const match of preamble.matchAll(/\\newcommand\{(\\[a-zA-Z]+)\}/g)) {
    const open = preamble.indexOf("{", match.index + match[0].length);
    found[match[1]] = preamble.slice(open + 1, closeBrace(preamble, open) - 1);
  }
  return found;
}

function unescapeHtml(text: string) {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function pandoc(latex: string) {
  latex += "\n\\end{document}\n";
  const run = spawnSync(
    "pandoc",
    [
      "-f",
      "latex",
      "-t",
      "html5",
      "--katex",
      "--section-divs",
      "--number-sections",
      "--wrap=none",
    ],
    { input: latex, encoding: "utf8", maxBuffer: 64 << 20 },
  );
  if (run.status !== 0) throw new Error(run.stderr);
  if (run.stderr.trim()) console.warn(run.stderr.trim());
  return run.stdout;
}

function build(slug: string): PaperDocument {
  const tex = readFileSync(join(dir, `${slug}.tex`), "utf8").replace(
    /(^|[^\\])%.*$/gm,
    "$1",
  );
  const [preamble, rest] = tex.split("\\begin{document}");
  let body = rest.split("\\end{document}")[0];
  const defs = macros(preamble);
  // pandoc expands these itself; KaTeX gets the same table.
  const header =
    preamble
      .split("\n")
      .filter((line) => /^\\(newcommand|newtheorem|theoremstyle)/.test(line))
      .join("\n") + "\n\\begin{document}\n";
  const render = (math: string, displayMode: boolean) =>
    katex.renderToString(math, {
      displayMode,
      macros: { ...defs },
      throwOnError: true,
      strict: false,
      trust: false,
    });

  for (const name of ["title", "author", "address", "email", "date"])
    body = dropCommand(body, name);
  body = body.replace(/\\maketitle/g, "");
  const abstractEnv = environment(body, "abstract");
  body = abstractEnv.rest;
  const bibliographyEnv = environment(body, "thebibliography");
  body = bibliographyEnv.rest;

  // ---- References: numbered in bibliography order, like \cite does.
  const entries = bibliographyEnv.inner
    .replace(/^\{[^}]*\}/, "")
    .split(/\\bibitem\{/)
    .slice(1)
    .map((chunk) => {
      const close = chunk.indexOf("}");
      return { key: chunk.slice(0, close), latex: chunk.slice(close + 1) };
    });
  const citeNumber = new Map(entries.map((entry, i) => [entry.key, i + 1]));

  // ---- Display maths, numbered globally as amsart does (no \numberwithin).
  const labels = new Map<string, string>();
  const blocks: string[] = [];
  let equation = 0;
  const block = (rows: { math: string; numbered: boolean }[]) => {
    const html = rows
      .map(({ math, numbered }) => {
        const label = math.match(/\\label\{([^}]+)\}/)?.[1];
        const clean = math
          .replace(/\\label\{[^}]+\}/g, "")
          .replace(/\\(notag|nonumber)\b/g, "")
          .trim();
        if (!clean) return "";
        let tag = "";
        if (numbered) {
          tag = String(++equation);
          if (label) labels.set(label, tag);
        }
        const typeset = render(tag ? `${clean}\\tag{${tag}}` : clean, true);
        return `<div class="paper-eq"${label ? ` id="${label}"` : ""}>${typeset}</div>`;
      })
      .join("");
    blocks.push(html);
    return `\n\nZZMATH${blocks.length - 1}ZZ\n\n`;
  };
  const displayMath =
    /\\begin\{(equation\*?|gather\*?|align\*?)\}([\s\S]*?)\\end\{\1\}|\\\[([\s\S]*?)\\\]/g;
  const extract = (src: string) =>
    src.replace(displayMath, (_, env: string, inner: string, bracket) => {
      if (bracket !== undefined)
        return block([{ math: bracket, numbered: false }]);
      const starred = env.endsWith("*");
      if (env.startsWith("equation"))
        return block([
          {
            math: inner,
            numbered: !starred && !/\\(notag|nonumber)\b/.test(inner),
          },
        ]);
      if (env.startsWith("align"))
        return block([
          {
            math: `\\begin{aligned}${inner}\\end{aligned}`,
            numbered: false,
          },
        ]);
      // gather: each row is centred on its own and numbered on its own.
      return block(
        inner.split(/\\\\(?![a-zA-Z])/).map((row) => ({
          math: row,
          numbered: !starred && !/\\(notag|nonumber)\b/.test(row),
        })),
      );
    });
  body = extract(body);
  const abstract = extract(abstractEnv.inner);

  // ---- Sections and theorem-like environments, theorems per section.
  const theoremNumbers: string[] = [];
  let section = 0;
  let subsection = 0;
  let theorem = 0;
  let lastNumber = "";
  const stack: string[] = [];
  for (const match of body.matchAll(
    /\\(section|subsection)(\*?)\{|\\begin\{([a-zA-Z*]+)\}|\\end\{([a-zA-Z*]+)\}|\\label\{([^}]+)\}/g,
  )) {
    const [, heading, star, begin, end, label] = match;
    if (heading && !star) {
      if (heading === "section") {
        section++;
        subsection = 0;
        theorem = 0;
        lastNumber = String(section);
      } else {
        subsection++;
        lastNumber = `${section}.${subsection}`;
      }
    } else if (begin) {
      stack.push(begin);
      if (THEOREMS.includes(begin)) {
        const number = `${section}.${++theorem}`;
        theoremNumbers.push(number);
        lastNumber = number;
      }
    } else if (end) {
      stack.pop();
    } else if (label) {
      labels.set(label, lastNumber);
    }
  }

  // ---- Cross-references and citations, resolved before pandoc sees them.
  const resolve = (src: string) =>
    src
      .replace(/\\eqref\{([^}]+)\}/g, (_, key: string) => {
        const number = labels.get(key);
        if (!number) throw new Error(`${slug}: no label ${key}`);
        return `\\hyperref[${key}]{(${number})}`;
      })
      .replace(/\\ref\{([^}]+)\}/g, (_, key: string) => {
        const number = labels.get(key);
        if (!number) throw new Error(`${slug}: no label ${key}`);
        return `\\hyperref[${key}]{${number}}`;
      })
      .replace(
        /\\cite(?:\[([^\]]*)\])?\{([^}]+)\}/g,
        (_, note: string | undefined, keys: string) => {
          const links = keys.split(",").map((raw) => {
            const key = raw.trim();
            const number = citeNumber.get(key);
            if (!number) throw new Error(`${slug}: no reference ${key}`);
            return `\\hyperref[ref-${key}]{${number}}`;
          });
          return `[${links.join(", ")}${note ? `, ${note}` : ""}]`;
        },
      );

  const finish = (html: string) =>
    html
      // The page title is the h1, so the paper's sections start at h2.
      .replace(
        /<(\/?)h([1-5])\b/g,
        (_, slash: string, level: string) => `<${slash}h${Number(level) + 1}`,
      )
      .replace(/<p>ZZMATH(\d+)ZZ<\/p>/g, (_, i) => blocks[Number(i)])
      .replace(/ZZMATH(\d+)ZZ/g, (_, i) => blocks[Number(i)])
      .replace(
        /<span class="math (inline|display)">([\s\S]*?)<\/span>/g,
        (_, kind: string, math: string) =>
          render(unescapeHtml(math), kind === "display"),
      )
      .replace(
        /<a href="#ref-([^"]+)"[^>]*>(\d+)<\/a>/g,
        (_, key: string, number: string) =>
          `<a class="paper-cite" href="#ref-${key}" data-ref="${key}">${number}</a>`,
      )
      .replace(/ data-reference-type="ref" data-reference="[^"]*"/g, "");

  let html = finish(pandoc(header + resolve(body)));

  // pandoc numbers theorem-like blocks in one global run; LaTeX numbers them
  // per section. Relabel them in document order.
  let next = 0;
  html = html.replace(
    new RegExp(
      `(<div(?: id="[^"]*")? class="(${THEOREMS.join("|")})">\\s*<p>)<(strong|em)>([A-Za-z]+) \\d+</\\3>`,
      "g",
    ),
    (_, open: string, kind: string, tag: string, name: string) =>
      `${open.replace(`class="${kind}"`, `class="paper-thm paper-${kind}"`)}<span class="paper-thm-label">${name} ${theoremNumbers[next++]}</span>`,
  );
  if (next !== theoremNumbers.length)
    throw new Error(
      `${slug}: relabelled ${next} of ${theoremNumbers.length} theorems`,
    );

  // Split into top-level sections. They never nest, so each one runs to the
  // next one's start; pandoc's endnotes, if any, come last.
  const notesAt = html.search(/<(aside|section) id="footnotes"/);
  const footnotes = notesAt < 0 ? "" : html.slice(notesAt);
  const main = notesAt < 0 ? html : html.slice(0, notesAt);
  const starts = [
    ...main.matchAll(/<section id="([^"]+)" class="level1[^"]*"[^>]*>/g),
  ];
  if (main.slice(0, starts[0].index).trim())
    throw new Error(`${slug}: content before the first section`);
  const sections = starts.map((start, i) => {
    const chunk = main
      .slice(start.index + start[0].length, starts[i + 1]?.index ?? main.length)
      .trim()
      .replace(/<\/section>$/, "");
    const heading = chunk.match(/^<h2[^>]*>([\s\S]*?)<\/h2>/);
    if (!heading)
      throw new Error(`${slug}: section ${start[1]} has no heading`);
    const number =
      heading[1].match(
        /<span class="header-section-number">([^<]+)<\/span>/,
      )?.[1] ?? null;
    return {
      id: start[1],
      number,
      title: heading[1]
        .replace(/<span class="header-section-number">[^<]+<\/span>/, "")
        .trim(),
      html: chunk.slice(heading[0].length).trim(),
    };
  });

  // References: one pandoc run for all entries, split back apart.
  const referenceHtml = finish(
    pandoc(
      header +
        entries
          .map((entry) => resolve(entry.latex.trim()))
          .join("\n\nZZREFSEPZZ\n\n"),
    ),
  )
    .split(/<p>ZZREFSEPZZ<\/p>/)
    .map((part) =>
      part
        .trim()
        .replace(/^<p>|<\/p>$/g, "")
        .trim(),
    );

  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
    if (
      !target.startsWith("ref-") &&
      !target.startsWith("fn") &&
      !ids.has(target)
    )
      throw new Error(`${slug}: link to missing #${target}`);
  }

  return {
    abstract: finish(pandoc(header + resolve(abstract)))
      .replace(/^<p>|<\/p>\s*$/g, "")
      .trim(),
    sections,
    footnotes,
    references: entries.map((entry, i) => ({
      key: entry.key,
      number: i + 1,
      html: referenceHtml[i],
    })),
  };
}

for (const paper of papers) {
  const doc = build(paper.slug);
  const out = join(dir, `${paper.slug}.json`);
  writeFileSync(out, JSON.stringify(doc));
  console.log(
    `${out}: ${doc.sections.length} sections, ${doc.references.length} references, ${(JSON.stringify(doc).length / 1024).toFixed(0)} KiB`,
  );
}
