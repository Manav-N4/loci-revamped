"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

const KEY = "loci.intro.v1";

/** First open: say honestly that this prototype walks trails from anywhere. */
export default function IntroCard() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {}
  }, []);
  const close = () => {
    setShow(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  };
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="absolute inset-0 z-50 flex items-end bg-ink/25 p-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ y: 40 }}
            animate={{ y: 0 }}
            className="w-full rounded-3xl bg-parchment p-6 shadow-xl"
          >
            <div className="text-[11px] uppercase tracking-wider text-ink-soft">Walking from anywhere</div>
            <p className="mt-2 text-[15px] leading-relaxed">
              This prototype lets you walk a trail from wherever you are. Your dot moves along the trail and LOCI
              behaves as if you were there. Real-time location comes in the full build.
            </p>
            <p className="mt-2 text-sm text-ink-soft">On the map, hold your dot to leave a voice note.</p>
            <button onClick={close} className="mt-5 w-full rounded-full bg-thread py-3 text-sm font-semibold text-white">
              Got it
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
