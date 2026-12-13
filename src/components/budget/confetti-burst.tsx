"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * A short confetti burst, fired by bumping `trigger`. Deliberately tiny and
 * dependency-free: a few dozen absolutely positioned chips that fall and fade.
 */

const COLORS = [
  "var(--gold)",
  "var(--good)",
  "var(--her-dress)",
  "var(--his-shirt)",
  "var(--cat-entertainment)",
];

const PIECES = Array.from({ length: 28 }, (_, i) => {
  // Deterministic spread so server and client markup agree.
  const angle = (i / 28) * Math.PI - Math.PI / 2;
  return {
    id: i,
    x: Math.sin(angle) * (110 + ((i * 37) % 90)),
    y: -(70 + ((i * 53) % 90)),
    rotate: ((i * 97) % 360) - 180,
    color: COLORS[i % COLORS.length],
    delay: ((i * 13) % 100) / 700,
    round: i % 3 === 0,
  };
});

export function ConfettiBurst({ trigger }: { trigger: number }) {
  const reduceMotion = useReducedMotion();

  // Each burst gets fresh keys, so bumping `trigger` remounts the chips and
  // replays the animation. They end at opacity 0 and simply stay there — no
  // state or timers needed.
  if (trigger === 0 || reduceMotion) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-1/3 z-[60] flex justify-center"
    >
      {PIECES.map((piece) => (
        <motion.span
          key={`${trigger}-${piece.id}`}
          className="absolute block"
          style={{
            width: piece.round ? 8 : 6,
            height: piece.round ? 8 : 11,
            borderRadius: piece.round ? 9999 : 2,
            backgroundColor: piece.color,
          }}
          initial={{ opacity: 1, x: 0, y: 0, scale: 0.6, rotate: 0 }}
          animate={{
            // Evenly spaced keyframes: up and out, then fall and fade.
            opacity: [1, 1, 0],
            x: piece.x,
            y: [0, piece.y, piece.y + 160],
            scale: [0.6, 1, 1],
            rotate: piece.rotate,
          }}
          transition={{ duration: 1.4, delay: piece.delay, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}
