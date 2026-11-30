"use client";
import { motion } from "framer-motion";

export type MascotState = "idle" | "found" | "quiet";

/** Placeholder mascot: a small fox carrying a lantern. Makes you feel found, not watched. */
export default function Mascot({ state = "idle", size = 64 }: { state?: MascotState; size?: number }) {
  const found = state === "found";
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden
      animate={found ? { y: [0, -5, 0], rotate: [0, -3, 0] } : state === "quiet" ? { y: 0, opacity: 0.75 } : { y: [0, -1.5, 0] }}
      transition={{ duration: found ? 1.2 : 3.2, repeat: Infinity, ease: "easeInOut" }}
    >
      {/* lantern glow */}
      <motion.circle
        cx="50"
        cy="38"
        r="11"
        fill="#f3c46b"
        animate={{ opacity: found ? [0.35, 0.7, 0.35] : 0.18 }}
        transition={{ duration: 1.4, repeat: Infinity }}
      />
      {/* tail */}
      <path d="M14 48 C4 46 4 34 12 32 C14 38 18 42 22 44 Z" fill="#d98e3a" />
      <path d="M8 42 C7 38 9 35 12 33 C11 37 11 40 13 43 Z" fill="#f8efe0" />
      {/* body */}
      <ellipse cx="28" cy="46" rx="12" ry="10" fill="#d97a3f" />
      <ellipse cx="28" cy="49" rx="6.5" ry="6" fill="#f8efe0" />
      {/* head */}
      <path d="M17 22 L20 10 L26 18 L32 18 L38 10 L41 22 C42 30 36 35 29 35 C22 35 16 30 17 22 Z" fill="#d97a3f" />
      <path d="M21 26 C24 32 34 32 37 26 C35 33 23 33 21 26 Z" fill="#f8efe0" />
      <path d="M21 13 L23 18 L20 19 Z M37 13 L35 18 L38 19 Z" fill="#7a3f22" opacity="0.5" />
      {found ? (
        <>
          <path d="M23 24 q2 -2.5 4 0" stroke="#3b2f25" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M31 24 q2 -2.5 4 0" stroke="#3b2f25" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="25" cy="24" r="1.7" fill="#3b2f25" />
          <circle cx="33" cy="24" r="1.7" fill="#3b2f25" />
        </>
      )}
      <circle cx="29" cy="28.5" r="1.4" fill="#3b2f25" />
      {/* arm + lantern */}
      <path d="M36 44 Q44 40 47 33" stroke="#b8642f" strokeWidth="3" fill="none" strokeLinecap="round" />
      <line x1="50" y1="29" x2="50" y2="32" stroke="#6b5440" strokeWidth="1.2" />
      <rect x="46" y="32" width="8" height="10" rx="2" fill="#f6d488" stroke="#6b5440" strokeWidth="1.3" />
      <rect x="47.5" y="42" width="5" height="1.8" rx="0.8" fill="#6b5440" />
    </motion.svg>
  );
}
