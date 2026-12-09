import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { papers } from "./papers";

// Same composition and palette as the site's main preview (public/og-image.png,
// scripts/generate-og.tsx): wordmark, an ASCII drawing, headline. The drawing
// is a fanned stack of manuscripts rather than any one paper's figure, and
// the footer line is derived from the paper list, so the card stays true as
// papers are added.

export const alt =
  "semicentric Papers. An ASCII drawing of a fanned stack of manuscripts.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#f7f7f5";
const INK = "#101010";
const MUTED = "#8c8b84";
const CELL = 7.5;
const CANVAS = { left: 270, top: 138, width: 660, height: 240 };
const SHEET = { width: 120, height: 162 };
// Front to back. Each sheet pivots on a point below the stack, like a hand
// of cards, so the back sheets fan out at the top.
const FAN = [0, -9, 9, -18, 18];
const BOTTOM = 190;
const PIVOT = { x: CANVAS.width / 2, y: BOTTOM + 300 };

type Glyph = { x: number; y: number; char: string; ink: boolean };

// Deterministic line lengths so the "text" looks set, not random each build.
function lineLength(sheet: number, row: number) {
  const n = Math.sin(sheet * 12.9898 + row * 78.233) * 43758.5453;
  return 0.55 + (n - Math.floor(n)) * 0.45;
}

function manuscripts(): Glyph[] {
  const columns = Math.floor(CANVAS.width / CELL);
  const rows = Math.floor(CANVAS.height / CELL);
  const grid = new Map<string, Glyph>();

  // Painter's order: each sheet blanks what it covers, sets its own text,
  // then traces its outline one cell thick.
  for (let sheet = FAN.length - 1; sheet >= 0; sheet--) {
    const angle = (FAN[sheet] * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Sheet frame: u across from its left edge, v down from its top edge.
    const toCanvas = (u: number, v: number) => {
      const x = u - SHEET.width / 2;
      const y = v - SHEET.height - (PIVOT.y - BOTTOM);
      return { x: PIVOT.x + x * cos - y * sin, y: PIVOT.y + x * sin + y * cos };
    };
    const toSheet = (px: number, py: number) => {
      const dx = px - PIVOT.x;
      const dy = py - PIVOT.y;
      const x = dx * cos + dy * sin;
      const y = -dx * sin + dy * cos;
      return {
        u: x + SHEET.width / 2,
        v: y + SHEET.height + (PIVOT.y - BOTTOM),
      };
    };

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const { u, v } = toSheet((column + 0.5) * CELL, (row + 0.5) * CELL);
        if (u <= 0 || u >= SHEET.width || v <= 0 || v >= SHEET.height) continue;
        const key = `${column},${row}`;
        grid.delete(key);
        const line = Math.floor(v / CELL);
        const across = (u - 2 * CELL) / (SHEET.width - 4 * CELL);
        if (across < 0 || across > 1) continue;
        if (sheet === 0 && (line === 3 || (line === 4 && across < 0.62))) {
          grid.set(key, { x: column, y: row, char: "#", ink: true });
        } else if (
          line >= 7 &&
          line <= 18 &&
          line % 2 === 1 &&
          across < lineLength(sheet, line)
        ) {
          grid.set(key, { x: column, y: row, char: ":", ink: false });
        }
      }
    }

    const corners = [
      toCanvas(0, 0),
      toCanvas(SHEET.width, 0),
      toCanvas(SHEET.width, SHEET.height),
      toCanvas(0, SHEET.height),
    ];
    corners.forEach((from, i) => {
      const to = corners[(i + 1) % 4];
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      for (let d = 0; d <= length; d += CELL / 3) {
        const column = Math.floor(
          (from.x + ((to.x - from.x) * d) / length) / CELL,
        );
        const row = Math.floor(
          (from.y + ((to.y - from.y) * d) / length) / CELL,
        );
        if (column < 0 || row < 0 || column >= columns || row >= rows) continue;
        grid.set(`${column},${row}`, {
          x: column,
          y: row,
          char: "#",
          ink: true,
        });
      }
    });
  }
  return [...grid.values()];
}

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

export default async function Image() {
  const fonts = join(process.cwd(), "app/papers/og");
  const [display, mono] = await Promise.all([
    readFile(join(fonts, "instrument-sans-600.ttf")),
    readFile(join(fonts, "ibm-plex-mono-700.ttf")),
  ]);
  const latest = papers
    .map((paper) => paper.date)
    .sort()
    .at(-1);
  const count = `${papers.length} ${papers.length === 1 ? "paper" : "papers"}`;
  const footer = latest
    ? `${count} · latest ${date.format(new Date(latest))}`
    : count;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: PAPER,
          color: INK,
          fontFamily: "Instrument Sans",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 64,
            top: 49,
            width: 1072,
            display: "flex",
            justifyContent: "center",
            fontSize: 56,
            letterSpacing: "-0.045em",
          }}
        >
          semicentric
        </div>
        <div
          style={{
            position: "absolute",
            left: CANVAS.left,
            top: CANVAS.top,
            width: CANVAS.width,
            height: CANVAS.height,
            display: "flex",
            fontFamily: "IBM Plex Mono",
          }}
        >
          {manuscripts().map(({ x, y, char, ink }) => (
            <span
              key={`${x}-${y}`}
              style={{
                position: "absolute",
                left: x * CELL,
                top: y * CELL,
                fontSize: 9,
                lineHeight: 1,
                color: ink ? INK : MUTED,
              }}
            >
              {char}
            </span>
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            left: 64,
            top: 398,
            width: 1072,
            display: "flex",
            justifyContent: "center",
            fontSize: 66,
            letterSpacing: "-0.045em",
            lineHeight: 1.04,
          }}
        >
          Papers
        </div>
        <div
          style={{
            position: "absolute",
            left: 64,
            top: 490,
            width: 1072,
            display: "flex",
            justifyContent: "center",
            fontFamily: "IBM Plex Mono",
            fontSize: 18,
            color: MUTED,
            letterSpacing: "0.02em",
          }}
        >
          {footer}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: "Instrument Sans",
          data: display,
          weight: 600,
          style: "normal",
        },
        { name: "IBM Plex Mono", data: mono, weight: 700, style: "normal" },
      ],
    },
  );
}
