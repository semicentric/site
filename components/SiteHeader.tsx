"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { TEXT_BLUR, TEXT_ENTRANCE } from "./entrance";
import { Wordmark } from "./shared";

function PapersLocation({ visible }: { visible: boolean }) {
  const progress = useMotionValue(0);
  const sharpOpacity = useTransform(progress, (value) => value * value);
  const blurOpacity = useTransform(progress, (value) => 2 * value * (1 - value));

  useEffect(() => {
    if (!visible) return;
    const entrance = animate(progress, 1, TEXT_ENTRANCE);
    return () => entrance.stop();
  }, [progress, visible]);

  return (
    <span className="site-location relative inline-flex gap-[inherit] text-sm font-medium text-body">
      <motion.span
        className="site-location-sharp inline-flex items-center gap-[inherit]"
        style={{ opacity: sharpOpacity }}
      >
        <span aria-hidden="true">/</span>
        <span aria-current="page">papers</span>
      </motion.span>
      <motion.span
        aria-hidden="true"
        className="site-location-blur absolute inset-0 inline-flex items-center gap-[inherit]"
        style={{ opacity: blurOpacity, filter: TEXT_BLUR }}
      >
        <span>/</span>
        <span>papers</span>
      </motion.span>
    </span>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const [wordmarkComplete, setWordmarkComplete] = useState(false);

  if (pathname !== "/" && pathname !== "/papers") return null;

  return (
    <header className="pointer-events-none absolute inset-x-0 top-10 z-10 px-6 sm:top-14 sm:px-12">
      <nav
        aria-label="Breadcrumb"
        className="-mt-[0.09em] flex w-fit items-center gap-1.5 text-[1.75rem] min-[360px]:gap-2.5 sm:text-[2rem]"
      >
        {/* The face carries ~0.09em of empty ascent above its letters, so pull the
          wordmark up by that much to match the footer's edge optically. */}
        <Link href="/" className="site-brand pointer-events-auto inline-flex">
          <Wordmark
            as="span"
            onAnimationComplete={() => setWordmarkComplete(true)}
          />
        </Link>
        {pathname === "/papers" && (
          <PapersLocation visible={wordmarkComplete} />
        )}
      </nav>
    </header>
  );
}
