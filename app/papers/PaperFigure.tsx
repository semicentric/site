"use client";

import { useEffect, useRef } from "react";
import {
  type Diagram,
  guideDashOffset,
  particleTransform,
  REST,
  scene,
  VIEW,
} from "./figures";

// Seconds per revolution at full energy.
const PERIOD_S = { "four-body": 9, "mixed-dimensional": 7 } as const;
// Time constants for waking and settling. Settling is slower so the figure
// glides to a stop instead of braking when the pointer leaves.
const WAKE_S = 0.32;
const SETTLE_S = 0.6;

export default function PaperFigure({ diagram }: { diagram: Diagram }) {
  const figure = useRef<HTMLDivElement>(null);
  const surface = useRef<SVGPathElement>(null);
  const grid = useRef<SVGPathElement>(null);
  const guide = useRef<SVGPathElement>(null);
  const bonds = useRef<SVGPathElement>(null);
  const particles = useRef<SVGGElement>(null);
  const projection = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const card = figure.current?.closest<HTMLElement>("[data-figure-hover]");
    if (!card) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const dots = Array.from(particles.current?.children ?? []);
    const speed = (Math.PI * 2) / PERIOD_S[diagram];
    const pose = { ...REST };
    let hovered = false;
    let focused = false;
    let frame = 0;
    let previous: number | undefined;

    const draw = () => {
      const next = scene(diagram, pose);
      if (next.projection) {
        surface.current?.setAttribute("d", next.surface);
        grid.current?.setAttribute("d", next.grid);
        projection.current?.setAttribute(
          "transform",
          particleTransform(next.projection),
        );
      } else {
        bonds.current?.setAttribute("d", next.bonds);
      }
      guide.current?.setAttribute("d", next.guide);
      guide.current?.setAttribute("stroke-dashoffset", guideDashOffset(pose));
      dots.forEach((dot, index) =>
        dot.setAttribute("transform", particleTransform(next.particles[index])),
      );
    };

    const tick = (now: number) => {
      // Clamp long gaps (background tab, dropped frames) so nothing jumps.
      const dt =
        previous === undefined ? 0 : Math.min(now - previous, 50) / 1000;
      previous = now;
      const target = hovered || focused ? 1 : 0;
      const tau = target > pose.energy ? WAKE_S : SETTLE_S;
      pose.energy += (target - pose.energy) * (1 - Math.exp(-dt / tau));
      pose.phase += speed * pose.energy * dt;

      if (target === 0 && pose.energy < 0.002) {
        pose.energy = 0;
        draw();
        frame = 0;
        previous = undefined;
        return;
      }
      draw();
      frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (motion.matches || frame) return;
      frame = requestAnimationFrame(tick);
    };
    const enter = (event: PointerEvent) => {
      // Touch fires pointerenter on tap; the figures are a hover detail only.
      if (event.pointerType === "touch") return;
      hovered = true;
      wake();
    };
    const leave = () => {
      hovered = false;
      wake();
    };
    const focusIn = (event: FocusEvent) => {
      // Keyboard focus only; a mouse click already counts as hover.
      focused = (event.target as Element).matches(":focus-visible");
      wake();
    };
    const focusOut = (event: FocusEvent) => {
      if (card.contains(event.relatedTarget as Node | null)) return;
      focused = false;
      wake();
    };

    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    card.addEventListener("focusin", focusIn);
    card.addEventListener("focusout", focusOut);
    return () => {
      cancelAnimationFrame(frame);
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", leave);
      card.removeEventListener("focusin", focusIn);
      card.removeEventListener("focusout", focusOut);
    };
  }, [diagram]);

  const initial = scene(diagram);

  return (
    <div
      ref={figure}
      className="papers-figure"
      data-ink={diagram === "four-body" || undefined}
      aria-hidden="true"
    >
      <svg
        className="papers-figure-art"
        viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
        fill="none"
      >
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
