/* eslint-disable @next/next/no-img-element */

/** An instant-style photo: thick bottom border, slight tilt, handwritten caption. */
export default function InstantPhoto({
  src,
  caption,
  sub,
  tilt = -3,
  width = 200,
}: {
  src: string;
  caption?: string;
  sub?: string;
  tilt?: number;
  width?: number;
}) {
  return (
    <figure
      className="shrink-0 bg-[#fbf7ef] p-2 pb-1 shadow-[0_10px_24px_-10px_rgba(59,47,37,0.45)]"
      style={{ width, transform: `rotate(${tilt}deg)` }}
    >
      <img src={src} alt={caption || "instant photo"} className="aspect-square w-full bg-parchment-deep object-cover" />
      <figcaption className="px-1 pb-1 pt-1.5 font-hand leading-tight text-ink">
        {caption && <div className="text-[15px]">{caption}</div>}
        {sub && <div className="text-[12px] text-ink-soft">{sub}</div>}
      </figcaption>
    </figure>
  );
}
