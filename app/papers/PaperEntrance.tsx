"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  CARD_ENTRANCE,
  CARD_TEXT_DELAY,
  cardEntranceDelay,
  TEXT_BLUR,
  TEXT_ENTRANCE,
} from "../../components/entrance";

// The same entrance as the landing page's project cards (ProjectCard): the
// plate fades in on the card's stagger, then its text un-blurs in after it.

export function PlateIn({
  index,
  children,
}: {
  index: number;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{
        ...CARD_ENTRANCE,
        delay: reduced ? 0 : cardEntranceDelay(index),
      }}
    >
      {children}
    </motion.div>
  );
}

export function TextIn({
  index,
  className,
  children,
}: {
  index: number;
  className?: string;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={{ opacity: 0, filter: reduced ? "blur(0px)" : TEXT_BLUR }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{
        ...TEXT_ENTRANCE,
        delay: reduced ? 0 : cardEntranceDelay(index) + CARD_TEXT_DELAY,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
