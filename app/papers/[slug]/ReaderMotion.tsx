"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  CSS_EASE,
  TEXT_BLUR,
  TEXT_ENTRANCE,
} from "../../../components/entrance";
import { useHydrationSafeReducedMotion } from "../../../components/useHydrationSafeReducedMotion";

const GLYPHS = "#%x/:;+=*";
const SWEEP_MS = 820;
const FLICKER_MS = 260;

/**
 * The break between sections: a rule of glyphs that sweeps in left to right
 * when it scrolls into view, each cell flickering through the site's ASCII
 * set before it settles. Static (already settled) without JS or with
 * reduced motion.
 */
export function SectionBreak({ label }: { label: string }) {
  const rule = useRef<HTMLSpanElement>(null);
  const [cells, setCells] = useState(40);
  const reduced = useHydrationSafeReducedMotion();

  // Fit the rule to its width in whole glyph cells.
  useLayoutEffect(() => {
    const element = rule.current;
    if (!element) return;
    const fit = () =>
      setCells(Math.max(8, Math.floor(element.clientWidth / 9)));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const element = rule.current;
    if (!element || reduced) return;
    const spans = Array.from(element.children) as HTMLSpanElement[];
    if (element.dataset.done) {
      spans.forEach((span) => (span.textContent = "·"));
      return;
    }
    spans.forEach((span) => (span.textContent = " "));
    let frame = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = now - start;
          let settled = 0;
          spans.forEach((span, i) => {
            const at = (i / spans.length) * SWEEP_MS;
            if (t >= at + FLICKER_MS) {
              span.textContent = "·";
              settled++;
            } else if (t >= at) {
              // Re-roll about every 45ms, not every frame.
              const roll = Math.floor((t - at) / 45) + i * 7;
              span.textContent = GLYPHS[roll % GLYPHS.length];
            }
          });
          if (settled < spans.length) frame = requestAnimationFrame(tick);
          else element.dataset.done = "1";
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 1, rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [cells, reduced]);

  return (
    <div className="paper-break" aria-hidden="true">
      <span className="paper-break-label">{label}</span>
      <span ref={rule} className="paper-break-rule">
        {Array.from({ length: cells }, (_, i) => (
          <span key={i}>·</span>
        ))}
      </span>
    </div>
  );
}

/** Section headings blur in as they arrive, timed like the site's text. */
export function SectionHeading({
  number,
  title,
}: {
  number: string | null;
  title: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.h2
      className="paper-section-title font-display"
      initial={{ opacity: 0, filter: reduced ? "blur(0px)" : TEXT_BLUR }}
      whileInView={{ opacity: 1, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ ...TEXT_ENTRANCE, delay: reduced ? 0 : 0.18 }}
    >
      {number && <span className="paper-section-number">{number}</span>}
      <span dangerouslySetInnerHTML={{ __html: title }} />
    </motion.h2>
  );
}

type Entry = { id: string; number: string | null; title: string };

/**
 * Contents with a reading-progress line. The section under the top third of
 * the viewport is the current one.
 */
export function Contents({ entries }: { entries: Entry[] }) {
  const [active, setActive] = useState<string | null>(null);
  const progress = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.33;
      let current: string | null = null;
      for (const entry of entries) {
        const element = document.getElementById(entry.id);
        if (element && element.getBoundingClientRect().top <= line)
          current = entry.id;
      }
      setActive(current);
      const body = document.querySelector<HTMLElement>(".paper-body");
      if (body && progress.current) {
        const box = body.getBoundingClientRect();
        const read = (line - box.top) / Math.max(1, box.height);
        progress.current.style.transform = `scaleY(${Math.min(1, Math.max(0, read))})`;
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [entries]);

  return (
    <nav className="paper-contents" aria-label="Contents">
      <span className="paper-contents-track" aria-hidden="true">
        <span ref={progress} className="paper-contents-progress" />
      </span>
      <ol>
        {entries.map((entry) => (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              aria-current={active === entry.id ? "location" : undefined}
            >
              <span className="paper-contents-number">
                {entry.number ?? "·"}
              </span>
              <span dangerouslySetInnerHTML={{ __html: entry.title }} />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

type Card = { html: string; x: number; y: number; above: boolean };

/**
 * Hovering a citation, an equation number or a theorem reference previews
 * what it points to, so reading doesn't mean jumping away and back.
 */
export function Previews({
  references,
}: {
  references: Record<string, string>;
}) {
  const [card, setCard] = useState<Card | null>(null);
  const [shown, setShown] = useState(false);
  const hide = useRef(0);
  const preview = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = preview.current;
    if (!element) return;
    element.toggleAttribute(
      "data-clipped",
      element.scrollHeight > element.clientHeight + 1,
    );
  }, [card]);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    const root = document.querySelector(".paper-reader");
    if (!root) return;

    const contentFor = (link: HTMLAnchorElement) => {
      const target = link.getAttribute("href")?.slice(1) ?? "";
      if (target.startsWith("ref-")) {
        const html = references[target.slice(4)];
        return html
          ? `<span class="paper-preview-ref">[${link.textContent}]</span> ${html}`
          : null;
      }
      const element = document.getElementById(target);
      if (!element) return null;
      if (element.classList.contains("paper-eq")) return element.innerHTML;
      if (element.classList.contains("paper-thm")) return element.innerHTML;
      return null;
    };

    const over = (event: Event) => {
      const link = (event.target as Element).closest?.("a[href^='#']");
      if (!(link instanceof HTMLAnchorElement) || !root.contains(link)) return;
      const html = contentFor(link);
      if (!html) return;
      window.clearTimeout(hide.current);
      const box = link.getBoundingClientRect();
      const above = box.top > window.innerHeight * 0.55;
      setCard({
        html,
        x: Math.min(
          Math.max(16, box.left + box.width / 2),
          window.innerWidth - 16,
        ),
        y: above ? box.top - 10 : box.bottom + 10,
        above,
      });
      requestAnimationFrame(() => setShown(true));
    };
    const out = (event: Event) => {
      const link = (event.target as Element).closest?.("a[href^='#']");
      if (!link) return;
      window.clearTimeout(hide.current);
      hide.current = window.setTimeout(() => setShown(false), 80);
    };
    const away = () => setShown(false);

    root.addEventListener("pointerover", over);
    root.addEventListener("pointerout", out);
    window.addEventListener("scroll", away, { passive: true });
    return () => {
      window.clearTimeout(hide.current);
      root.removeEventListener("pointerover", over);
      root.removeEventListener("pointerout", out);
      window.removeEventListener("scroll", away);
    };
  }, [references]);

  if (!card) return null;
  return (
    <div
      ref={preview}
      className="paper-preview"
      data-above={card.above || undefined}
      aria-hidden="true"
      style={{
        left: card.x,
        top: card.y,
        opacity: shown ? 1 : 0,
        filter: shown ? "blur(0px)" : "blur(4px)",
        transition: `opacity 0.22s ${CSS_EASE}, filter 0.22s ${CSS_EASE}`,
      }}
      onTransitionEnd={() => !shown && setCard(null)}
      dangerouslySetInnerHTML={{ __html: card.html }}
    />
  );
}
