export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 text-center">
      <svg width="120" height="28" viewBox="0 0 120 28" aria-hidden className="mb-6">
        <path
          d="M4 18 C 20 6, 34 26, 50 14 S 80 4, 92 16 S 112 22, 116 10"
          fill="none"
          stroke="var(--color-thread)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="50" cy="14" r="3.5" fill="var(--color-thread)" />
        <circle cx="92" cy="16" r="3.5" fill="var(--color-amber)" />
      </svg>
      <h1 className="text-5xl font-semibold tracking-[0.2em] text-thread">LOCI</h1>
      <p className="mt-4 max-w-[18rem] text-base leading-relaxed text-ink-soft">
        A city you explore where people you trust, and people worth trusting, have left trails for
        you to find.
      </p>
      <p className="mt-10 rounded-full bg-parchment-deep px-4 py-1.5 text-xs text-ink-soft">
        Walking from anywhere · AECS Layout
      </p>
    </div>
  );
}
