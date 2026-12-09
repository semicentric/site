"use client";

import { useInView } from "framer-motion";
import { useEffect, useRef } from "react";
import { useHydrationSafeReducedMotion } from "../../components/useHydrationSafeReducedMotion";

export type Diagram = "four-body" | "mixed-dimensional";

type Vector = readonly [number, number, number];
type Point = { x: number; y: number; scale: number };
type Scene = {
  surface: string;
  grid: string;
  guide: string;
  bonds: string;
  particles: Point[];
  projection?: Point;
};

const TAU = Math.PI * 2;
const PERIOD_MS = 22_000;
const FRAME_MS = 1000 / 60;
const BASE: Vector[] = [
  [-37, -22, -25],
  [37, -22, -25],
  [0, -22, 41],
];
const TETRAHEDRON: Vector[] = [...BASE, [0, 37, -4]];
const BONDS = [
  [0, 1],
  [1, 2],
  [2, 0],
  [0, 3],
  [1, 3],
  [2, 3],
];
const ORBIT: Vector[] = Array.from({ length: 40 }, (_, i) => {
  const angle = (i * TAU) / 40;
  return [58 * Math.cos(angle), -22, 58 * Math.sin(angle)];
});

const PLANE_Y = -21;
const PLANE_EDGE = 53;
const PLANE: Vector[] = [
  [-PLANE_EDGE, PLANE_Y, -PLANE_EDGE],
  [PLANE_EDGE, PLANE_Y, -PLANE_EDGE],
  [PLANE_EDGE, PLANE_Y, PLANE_EDGE],
  [-PLANE_EDGE, PLANE_Y, PLANE_EDGE],
];
const GRID: Vector[][] = [-27, 0, 27].flatMap((step) => [
  [
    [step, PLANE_Y, -PLANE_EDGE],
    [step, PLANE_Y, PLANE_EDGE],
  ],
  [
    [-PLANE_EDGE, PLANE_Y, step],
    [PLANE_EDGE, PLANE_Y, step],
  ],
]);
const CONFINED: Vector[] = [
  [-27, PLANE_Y, 3],
  [23, PLANE_Y, -13],
  [11, PLANE_Y, 26],
];

function camera(yaw: number, pitch: number) {
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);

  return ([x, y, z]: Vector): Point => {
    const horizontal = x * cosYaw - z * sinYaw;
    const depth = x * sinYaw + z * cosYaw;
    const vertical = y * cosPitch - depth * sinPitch;
    const scale = 340 / (340 - (y * sinPitch + depth * cosPitch));

    return { x: 120 + horizontal * scale, y: 80 - vertical * scale, scale };
  };
}

function coordinates({ x, y }: Point) {
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

function path(points: Point[], closed = false) {
  return `M${points.map(coordinates).join("L")}${closed ? "Z" : ""}`;
}

const ORBIT_PATH = path(ORBIT.map(camera(0, 0.57)), true);

function scene(diagram: Diagram, angle: number): Scene {
  if (diagram === "four-body") {
    const project = camera(angle + 0.35, 0.57);
    const particles = TETRAHEDRON.map(project);

    return {
      surface: "",
      grid: "",
      guide: ORBIT_PATH,
      bonds: BONDS.map(([a, b]) => path([particles[a], particles[b]])).join(
        " ",
      ),
      particles,
    };
  }

  const project = camera(0.61 + Math.sin(angle) * 0.19, 0.48);
  const x = Math.sin(angle) * 21;
  const z = Math.cos(angle) * 17 - 6;
  const raised = project([x, 39 + 4 * Math.sin(angle * 2), z]);
  const projection = project([x, PLANE_Y, z]);

  return {
    surface: path(PLANE.map(project), true),
    grid: GRID.map((line) => path(line.map(project))).join(" "),
    guide: path([projection, raised]),
    bonds: "",
    particles: [...CONFINED.map(project), raised],
    projection,
  };
}

function particleTransform(point: Point) {
  return `translate(${coordinates(point)}) scale(${point.scale.toFixed(3)})`;
}

const INITIAL_SCENES = {
  "four-body": scene("four-body", 0),
  "mixed-dimensional": scene("mixed-dimensional", 0),
};

export default function PaperFigure({ diagram }: { diagram: Diagram }) {
  const figure = useRef<HTMLDivElement>(null);
  const surface = useRef<SVGPathElement>(null);
  const grid = useRef<SVGPathElement>(null);
  const guide = useRef<SVGPathElement>(null);
  const bonds = useRef<SVGPathElement>(null);
  const particles = useRef<SVGGElement>(null);
  const projection = useRef<SVGCircleElement>(null);
  const elapsed = useRef(0);
  const inView = useInView(figure);
  const reduced = useHydrationSafeReducedMotion();
  const initial = INITIAL_SCENES[diagram];

  useEffect(() => {
    if (!inView || reduced) return;

    const dots = Array.from(particles.current?.children ?? []);
    let previous: number | undefined;
    let frame = 0;
    let drawnFrame = -1;
    let active = true;

    function draw(now: number) {
      if (previous !== undefined)
        elapsed.current += Math.min(now - previous, 48);
      previous = now;
      frame = requestAnimationFrame(draw);

      const nextFrame = Math.floor((elapsed.current + 0.5) / FRAME_MS);
      if (nextFrame === drawnFrame) return;
      drawnFrame = nextFrame;
      const pose = scene(
        diagram,
        ((elapsed.current % PERIOD_MS) / PERIOD_MS) * TAU,
      );

      if (pose.projection) {
        surface.current?.setAttribute("d", pose.surface);
        grid.current?.setAttribute("d", pose.grid);
        guide.current?.setAttribute("d", pose.guide);
        projection.current?.setAttribute(
          "transform",
          particleTransform(pose.projection),
        );
      } else {
        bonds.current?.setAttribute("d", pose.bonds);
      }

      dots.forEach((dot, index) => {
        dot.setAttribute("transform", particleTransform(pose.particles[index]));
      });
    }

    const entrance = figure.current
      ?.getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName === "papers-plate-enter",
      );
    const start = () => {
      if (active) frame = requestAnimationFrame(draw);
    };
    if (entrance) void entrance.finished.then(start, start);
    else start();

    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, [diagram, inView, reduced]);

  return (
    <div
      ref={figure}
      className="papers-figure"
      data-ink={diagram === "four-body" || undefined}
      aria-hidden="true"
    >
      <svg className="papers-figure-art" viewBox="0 0 240 160" fill="none">
        <path
          ref={surface}
          d={initial.surface}
          fill="currentColor"
          fillOpacity=".065"
          stroke="currentColor"
          strokeDasharray="2.5 3"
          strokeOpacity=".75"
        />
        <path
          ref={grid}
          d={initial.grid}
          stroke="currentColor"
          strokeOpacity=".24"
        />
        <path
          ref={guide}
          d={initial.guide}
          stroke="currentColor"
          strokeDasharray="2 3"
          strokeOpacity=".62"
        />
        <path
          ref={bonds}
          d={initial.bonds}
          stroke="currentColor"
          strokeWidth="1.25"
          strokeOpacity=".77"
        />
        {initial.projection && (
          <circle
            ref={projection}
            transform={particleTransform(initial.projection)}
            r="2.4"
            stroke="currentColor"
            strokeOpacity=".5"
          />
        )}
        <g ref={particles}>
          {initial.particles.map((point, index) => (
            <g key={index} transform={particleTransform(point)}>
              {index === 3 ? (
                <>
                  <circle
                    r="5.6"
                    fill="var(--figure-paper)"
                    stroke="currentColor"
                  />
                  <circle r="2.2" fill="currentColor" />
                </>
              ) : (
                <circle r="4.4" fill="currentColor" />
              )}
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
