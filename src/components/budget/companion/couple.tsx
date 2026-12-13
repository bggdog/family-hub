"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { CSSProperties } from "react";
import type { CompanionMood } from "@/lib/budget/companion";

/*
 * The couple is hand-drawn in one 220x170 viewBox so both figures share a
 * ground line and can reach each other.
 *
 *   - She stands left: shorter, long dark hair, A-line dress.
 *   - He stands right: a head taller, slender, dark hair, shirt and trousers.
 *
 * Every mood supplies its own arm paths rather than rotating a rest pose, so
 * hands land exactly where the pose needs them (meeting for a high five,
 * holding a slice between them). Motion is layered on top: the upper bodies
 * bob, props drift, and arms get a small sway.
 *
 * Colors come from theme tokens via `style`, not presentation attributes —
 * `fill="var(--x)"` does not resolve in SVG attributes, only in CSS.
 */

type Pose = {
  /** Her arm nearest him (right arm) and far arm (left). */
  herNear: string;
  herFar: string;
  /** His arm nearest her (left arm) and far arm (right). */
  hisNear: string;
  hisFar: string;
  herMouth: string;
  hisMouth: string;
  /** Degrees of head tilt. */
  herTilt: number;
  hisTilt: number;
  /** Open mouths are filled in. */
  openMouths?: boolean;
};

// Shoulder anchors; every arm path starts at one of these.
const HER_NEAR = "86 90";
const HER_FAR = "66 90";
const HIS_NEAR = "131 74";
const HIS_FAR = "153 74";

const POSES: Record<CompanionMood, Pose> = {
  // Palms meet above and between them.
  cheer: {
    herNear: `M ${HER_NEAR} Q 98 74 104 50`,
    herFar: `M ${HER_FAR} Q 54 100 57 114`,
    hisNear: `M ${HIS_NEAR} Q 121 62 116 46`,
    hisFar: `M ${HIS_FAR} Q 167 86 165 104`,
    herMouth: "M 69 71 q 7 9 14 0",
    hisMouth: "M 134.5 54 q 7.5 9 15 0",
    herTilt: 4,
    hisTilt: -4,
  },
  // Both hold the same slice between them.
  snack: {
    herNear: `M ${HER_NEAR} Q 95 96 103 92`,
    herFar: `M ${HER_FAR} Q 56 102 59 116`,
    hisNear: `M ${HIS_NEAR} Q 126 84 118 90`,
    hisFar: `M ${HIS_FAR} Q 165 88 163 106`,
    herMouth: "M 70 72 q 6 7 12 0",
    hisMouth: "M 135.5 54.5 q 6.5 7 13 0",
    herTilt: 7,
    hisTilt: -7,
  },
  // Holding hands, arms relaxed.
  calm: {
    herNear: `M ${HER_NEAR} Q 94 102 105 113`,
    herFar: `M ${HER_FAR} Q 57 104 60 118`,
    hisNear: `M ${HIS_NEAR} Q 126 94 114 113`,
    hisFar: `M ${HIS_FAR} Q 162 94 160 112`,
    herMouth: "M 70 72 q 6 6 12 0",
    hisMouth: "M 136.5 55.5 q 5.5 3 11 0",
    herTilt: 5,
    hisTilt: -3,
  },
  // Hands up beside their faces, playfully horrified.
  shock: {
    herNear: `M ${HER_NEAR} Q 97 78 95 62`,
    herFar: `M ${HER_FAR} Q 55 78 57 62`,
    hisNear: `M ${HIS_NEAR} Q 122 60 124 45`,
    hisFar: `M ${HIS_FAR} Q 162 60 160 45`,
    herMouth: "M 76 70.4 a 2.8 3.6 0 1 0 0.1 0",
    hisMouth: "M 142 52.2 a 3 3.8 0 1 0 0.1 0",
    herTilt: -5,
    hisTilt: 5,
    openMouths: true,
  },
  // Big overhead stretch.
  wake: {
    herNear: `M ${HER_NEAR} Q 98 68 96 44`,
    herFar: `M ${HER_FAR} Q 54 68 56 44`,
    hisNear: `M ${HIS_NEAR} Q 122 50 126 26`,
    hisFar: `M ${HIS_FAR} Q 162 50 158 26`,
    herMouth: "M 76 70.8 a 2.4 3.2 0 1 0 0.1 0",
    hisMouth: "M 142 52.6 a 2.6 3.4 0 1 0 0.1 0",
    herTilt: -6,
    hisTilt: 6,
    openMouths: true,
  },
};

/** Upper-body bob, one entry per mood: [amplitude px, seconds]. */
const BOB: Record<CompanionMood, [number, number]> = {
  cheer: [3.5, 0.7],
  snack: [1.4, 2.4],
  calm: [1.6, 3],
  shock: [2.2, 0.45],
  wake: [2.4, 3.4],
};

const skin: CSSProperties = { fill: "var(--skin-warm)" };
const skinShade: CSSProperties = { fill: "var(--skin-warm-shade)" };
const hair: CSSProperties = { fill: "var(--hair-dark)" };
const armStyle: CSSProperties = {
  stroke: "var(--skin-warm)",
  strokeWidth: 6.5,
  strokeLinecap: "round",
  fill: "none",
};
const herLeg: CSSProperties = {
  stroke: "var(--skin-warm-shade)",
  strokeWidth: 6.5,
  strokeLinecap: "round",
};
const hisLeg: CSSProperties = {
  stroke: "var(--his-pants)",
  strokeWidth: 7.5,
  strokeLinecap: "round",
};

export function Couple({
  mood,
  className,
}: {
  mood: CompanionMood;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const pose = POSES[mood];
  const [bobAmount, bobDuration] = BOB[mood];

  const bob = reduceMotion
    ? {}
    : {
        animate: { y: [0, -bobAmount, 0] },
        transition: {
          duration: bobDuration,
          repeat: Infinity,
          ease: "easeInOut" as const,
        },
      };

  const mouthStyle: CSSProperties = {
    stroke: "var(--hair-dark)",
    strokeWidth: 1.7,
    strokeLinecap: "round",
    fill: pose.openMouths ? "var(--hair-dark)" : "none",
  };

  return (
    /* viewBox is cropped tight to the figures so they fill their container
       rather than floating in empty margins. */
    <svg
      viewBox="40 8 158 150"
      className={className}
      role="img"
      aria-label={ARIA_LABELS[mood]}
    >
      <ellipse cx="76" cy="148" rx="24" ry="4.5" fill="rgb(42 38 34 / 12%)" />
      <ellipse cx="142" cy="152" rx="26" ry="4.5" fill="rgb(42 38 34 / 12%)" />

      {/* ---------------- She ---------------- */}
      <g>
        <path d="M 71 122 V 145" style={herLeg} />
        <path d="M 82 122 V 145" style={herLeg} />

        <motion.g {...bob}>
          {/* Long hair falls behind her shoulders */}
          <path
            d="M 63 66 q -5 28 1 36 q 12 5 24 0 q 6 -8 1 -36 z"
            style={hair}
          />
          {/* Far arm sits behind the dress */}
          <path d={pose.herFar} style={armStyle} />
          {/* Neck */}
          <path d="M 73 74 h 6 v 14 h -6 z" style={skinShade} />
          {/* A-line dress */}
          <path
            d="M 66 86 h 20 l 7 38 q -17 5 -34 0 z"
            style={{ fill: "var(--her-dress)" }}
          />

          <motion.g
            style={{ transformBox: "view-box", transformOrigin: "76px 82px" }}
            animate={reduceMotion ? {} : { rotate: [0, pose.herTilt, 0] }}
            transition={{
              duration: bobDuration * 1.3,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <circle cx="76" cy="68" r="12.5" style={skin} />
            {/* Fringe */}
            <path
              d="M 63.5 66 a 12.5 12.5 0 0 1 25 0 q -7 -8 -12.5 -4.5 q -6 -3.5 -12.5 4.5 z"
              style={hair}
            />
            <circle cx="71.5" cy="66" r="1.6" style={hair} />
            <circle cx="80.5" cy="66" r="1.6" style={hair} />
            <path d={pose.herMouth} style={mouthStyle} />
            <circle cx="66.5" cy="71" r="2.4" fill="rgb(224 122 143 / 50%)" />
            <circle cx="85.5" cy="71" r="2.4" fill="rgb(224 122 143 / 50%)" />
          </motion.g>

          <motion.g
            style={{ transformBox: "view-box", transformOrigin: "86px 90px" }}
            animate={
              reduceMotion ? {} : { rotate: [0, mood === "cheer" ? -7 : -3, 0] }
            }
            transition={{
              duration: bobDuration * 0.8,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <path d={pose.herNear} style={armStyle} />
          </motion.g>
        </motion.g>
      </g>

      {/* ---------------- He ---------------- */}
      <g>
        <path d="M 137 116 V 149" style={hisLeg} />
        <path d="M 148 116 V 149" style={hisLeg} />

        <motion.g {...bob}>
          <path d={pose.hisFar} style={armStyle} />
          {/* Neck */}
          <path d="M 139 58 h 6 v 14 h -6 z" style={skinShade} />
          {/* Trousers */}
          <path
            d="M 132 106 h 20 v 14 h -20 z"
            style={{ fill: "var(--his-pants)" }}
          />
          {/* Slim shirt */}
          <path
            d="M 131 70 h 22 v 38 q -11 3 -22 0 z"
            style={{ fill: "var(--his-shirt)" }}
          />
          {/* Collar notch */}
          <path
            d="M 138 70 h 8 l -4 5 z"
            fill="rgb(255 255 255 / 25%)"
          />

          <motion.g
            style={{ transformBox: "view-box", transformOrigin: "142px 64px" }}
            animate={reduceMotion ? {} : { rotate: [0, pose.hisTilt, 0] }}
            transition={{
              duration: bobDuration * 1.15,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <circle cx="142" cy="50" r="13" style={skin} />
            {/* Short dark hair with a slight sweep */}
            <path
              d="M 129 48 a 13 13 0 0 1 26 0 q -5 -7 -14 -5.5 q -7.5 1.5 -12 5.5 z"
              style={hair}
            />
            <circle cx="137.5" cy="48" r="1.7" style={hair} />
            <circle cx="146.5" cy="48" r="1.7" style={hair} />
            <path d={pose.hisMouth} style={mouthStyle} />
          </motion.g>

          <motion.g
            style={{ transformBox: "view-box", transformOrigin: "131px 74px" }}
            animate={
              reduceMotion ? {} : { rotate: [0, mood === "cheer" ? 7 : 3, 0] }
            }
            transition={{
              duration: bobDuration * 0.8,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <path d={pose.hisNear} style={armStyle} />
          </motion.g>
        </motion.g>
      </g>

      {/* ---------------- Mood props ---------------- */}
      <AnimatePresence mode="wait">
        {mood === "cheer" ? (
          <motion.g
            key="spark"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }}
            exit={{ opacity: 0, scale: 0.4 }}
            transition={{ duration: 0.9, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformBox: "view-box", transformOrigin: "110px 46px" }}
          >
            <path
              d="M 110 36 l 2.6 7.4 L 120 46 l -7.4 2.6 L 110 56 l -2.6 -7.4 L 100 46 l 7.4 -2.6 z"
              style={{ fill: "var(--gold)" }}
            />
          </motion.g>
        ) : null}

        {mood === "snack" ? (
          <motion.g
            key="pizza"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: [0, -1.5, 0] }}
            exit={{ opacity: 0, y: 6 }}
            transition={{
              y: { duration: 2.4, repeat: Infinity, ease: "easeInOut" },
              opacity: { duration: 0.3 },
            }}
          >
            {/* Slice: crust at the bottom, cheese wedge up */}
            <path d="M 111 72 l 10 20 h -20 z" fill="#f3b73f" />
            <path d="M 101 92 h 20 a 10 4 0 0 1 -20 0 z" fill="#d98c2b" />
            <circle cx="111" cy="82" r="1.9" fill="#e4603f" />
            <circle cx="107" cy="88" r="1.7" fill="#e4603f" />
            <circle cx="115" cy="88" r="1.7" fill="#e4603f" />
          </motion.g>
        ) : null}

        {mood === "calm" ? (
          <motion.g
            key="heart"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: [0.45, 0.95, 0.45], y: [0, -5, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            <path
              d="M 110 96 c -4 -5 -10 -2 -10 3 c 0 5 7 8 10 11 c 3 -3 10 -6 10 -11 c 0 -5 -6 -8 -10 -3 z"
              style={{ fill: "var(--her-dress)" }}
            />
          </motion.g>
        ) : null}

        {mood === "shock" ? (
          <motion.g key="sweat">
            {[
              { cx: 92, cy: 54, delay: 0 },
              { cx: 159, cy: 36, delay: 0.5 },
            ].map((drop) => (
              <motion.path
                key={drop.cx}
                d={`M ${drop.cx} ${drop.cy} c -3.5 5 -3.5 8 0 8 c 3.5 0 3.5 -3 0 -8 z`}
                fill="#6fb0d2"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: [0, 1, 0], y: [-4, 10, 14] }}
                transition={{
                  duration: 1.3,
                  repeat: Infinity,
                  delay: drop.delay,
                  ease: "easeIn",
                }}
              />
            ))}
          </motion.g>
        ) : null}

        {mood === "wake" ? (
          <motion.g key="zzz">
            {[
              { x: 168, y: 28, size: 12, delay: 0 },
              { x: 180, y: 18, size: 9, delay: 0.7 },
            ].map((z) => (
              <motion.text
                key={z.x}
                x={z.x}
                y={z.y}
                fontSize={z.size}
                fontWeight="700"
                style={{ fill: "var(--muted-foreground)" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.9, 0], y: [0, -9] }}
                transition={{
                  duration: 2.4,
                  repeat: Infinity,
                  delay: z.delay,
                  ease: "easeOut",
                }}
              >
                z
              </motion.text>
            ))}
          </motion.g>
        ) : null}
      </AnimatePresence>
    </svg>
  );
}

const ARIA_LABELS: Record<CompanionMood, string> = {
  cheer: "Illustration: the two of them high-fiving over a healthy budget",
  snack: "Illustration: the two of them sharing a slice of pizza",
  calm: "Illustration: the two of them holding hands, budget getting tight",
  shock: "Illustration: the two of them looking shocked at going over budget",
  wake: "Illustration: the two of them stretching at the start of a new week",
};
