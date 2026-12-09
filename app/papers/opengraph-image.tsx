import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { type Diagram, type Pose, scene, VIEW } from "./figures";
import { papers } from "./papers";

export const alt =
  "Semicentric Papers: the four-body Efimov papers, each with its particle diagram.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#f7f7f5";
const INK = "#101010";
const BODY = "#75746e";
const PLATE = {
  "four-body": { paper: "#1d1d1b", ink: "#f3f2eb" },
  "mixed-dimensional": { paper: "#eae9e4", ink: "#191919" },
} as const;
// A still from partway through each figure's hover motion: more depth than
// the rest pose, which is drawn face-on for the page.
const STILL: Record<Diagram, Pose> = {
  "four-body": { phase: 0.42, energy: 0.35 },
  "mixed-dimensional": { phase: 0.9, energy: 0.6 },
};

function Plate({ diagram, width }: { diagram: Diagram; width: number }) {
  const { paper, ink } = PLATE[diagram];
  const shot = scene(diagram, STILL[diagram]);
  // Same framing as the page: the art is 78% of the plate's width.
  const art = width * 0.78;
  return (
    <div
      style={{
        display: "flex",
        width,
        height: width / 2,
        background: paper,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <svg
        width={art}
        height={width / 2}
        viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
        fill="none"
      >
        {shot.surface && (
          <path
            d={shot.surface}
            fill={ink}
            fillOpacity={0.065}
            stroke={ink}
            strokeDasharray="2.5 3"
            strokeOpacity={0.75}
          />
        )}
        {shot.grid && <path d={shot.grid} stroke={ink} strokeOpacity={0.24} />}
        <path
          d={shot.guide}
          stroke={ink}
          strokeDasharray="2 3"
          strokeOpacity={0.62}
        />
        {shot.bonds && (
          <path
            d={shot.bonds}
            stroke={ink}
            strokeWidth={1.25}
            strokeOpacity={0.77}
          />
        )}
        {shot.projection && (
          <circle
            cx={shot.projection.x}
            cy={shot.projection.y}
            r={2.4 * shot.projection.scale}
            stroke={ink}
            strokeOpacity={0.5}
          />
        )}
        {shot.particles.map((point, index) =>
          index === 3 ? (
            <g key={index}>
              <circle
                cx={point.x}
                cy={point.y}
                r={5.6 * point.scale}
                fill={paper}
                stroke={ink}
              />
              <circle
                cx={point.x}
                cy={point.y}
                r={2.2 * point.scale}
                fill={ink}
              />
            </g>
          ) : (
            <circle
              key={index}
              cx={point.x}
              cy={point.y}
              r={4.4 * point.scale}
              fill={ink}
            />
          ),
        )}
      </svg>
    </div>
  );
}

export default async function Image() {
  const fonts = join(process.cwd(), "app/papers/og");
  const [display, body] = await Promise.all([
    readFile(join(fonts, "instrument-sans-600.ttf")),
    readFile(join(fonts, "inter-500.ttf")),
  ]);
  const shown = papers.filter((paper) => paper.figure).slice(0, 2);
  const plateWidth = (size.width - 64 * 2 - 40) / 2;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 64px 8px",
          background: PAPER,
          color: INK,
          fontFamily: "Inter",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              fontFamily: "Instrument Sans",
              fontSize: 60,
              letterSpacing: "-0.04em",
              lineHeight: 1,
            }}
          >
            Semicentric Papers
          </div>
          <div style={{ fontSize: 22, color: BODY }}>semicentric.co/papers</div>
        </div>

        <div style={{ display: "flex", gap: 40, marginTop: 44 }}>
          {shown.map((paper) => (
            <div
              key={paper.slug}
              style={{
                display: "flex",
                flexDirection: "column",
                width: plateWidth,
              }}
            >
              <Plate diagram={paper.figure!} width={plateWidth} />
              <div
                style={{
                  marginTop: 22,
                  fontFamily: "Instrument Sans",
                  fontSize: 25,
                  lineHeight: 1.16,
                  letterSpacing: "-0.03em",
                }}
              >
                {paper.title}
              </div>
            </div>
          ))}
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
        { name: "Inter", data: body, weight: 500, style: "normal" },
      ],
    },
  );
}
