"use client";

import { motion, useReducedMotion } from "motion/react";

/* 逐字起：每一字先散、后聚，带一点墨晕（blur） */
export default function SplitText({
  text,
  className = "",
  delay = 0,
  stagger = 0.045,
  duration = 0.62,
  y = 16,
}) {
  const reduce = useReducedMotion();
  const chars = Array.from(String(text || ""));

  if (reduce) return <span className={className}>{text}</span>;

  return (
    <span className={className} aria-label={text}>
      {chars.map((ch, i) => (
        <motion.span
          key={`${ch}-${i}`}
          className="split-char"
          aria-hidden="true"
          initial={{ opacity: 0, y, filter: "blur(9px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration, delay: delay + i * stagger, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {ch === " " ? "\u00A0" : ch}
        </motion.span>
      ))}
    </span>
  );
}
