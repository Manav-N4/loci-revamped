/**
 * Generates illustrated SVG avatars (public/avatars) and postcard-style instants (public/media).
 * Not photos of real people. Deterministic; rerun any time.
 *   npx tsx scripts/gen-art.ts
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const write = (rel: string, svg: string) => {
  const f = path.join(root, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, svg.replace(/\n\s*/g, ""));
};

// ---------- avatars ----------
type Av = { id: string; bg: string; skin: string; hair: string; style: "bun" | "short" | "long" | "cap" | "curly"; extra?: string };
const avatars: Av[] = [
  { id: "you", bg: "#F2C98A", skin: "#C98F62", hair: "#2B211B", style: "short" },
  { id: "ananya", bg: "#F3B7A0", skin: "#B97A55", hair: "#2A1E18", style: "bun", extra: "#C8643B" },
  { id: "rohan", bg: "#BFD8C2", skin: "#A86F4C", hair: "#1F1915", style: "curly" },
  { id: "imran", bg: "#C9C3E6", skin: "#9A6643", hair: "#3A2C22", style: "cap", extra: "#4F6D7A" },
  { id: "meera", bg: "#F1D98B", skin: "#C4885E", hair: "#26201B", style: "long", extra: "#7A4E8C" },
];

function avatar(a: Av) {
  const hair = {
    short: `<path d="M30 44 C30 26 70 26 70 44 C66 36 58 33 50 33 C42 33 34 36 30 44Z" fill="${a.hair}"/>`,
    bun: `<circle cx="50" cy="24" r="9" fill="${a.hair}"/><path d="M29 46 C28 26 72 26 71 46 C66 36 58 32 50 32 C42 32 34 36 29 46Z" fill="${a.hair}"/><circle cx="62" cy="30" r="3" fill="${a.extra}"/>`,
    curly: `<g fill="${a.hair}"><circle cx="34" cy="38" r="8"/><circle cx="42" cy="31" r="9"/><circle cx="52" cy="29" r="9"/><circle cx="62" cy="32" r="9"/><circle cx="68" cy="40" r="7"/></g>`,
    cap: `<path d="M30 42 C30 26 70 26 70 42Z" fill="${a.extra}"/><path d="M62 40 L80 42 L68 44Z" fill="${a.extra}"/>`,
    long: `<path d="M28 70 C24 40 32 28 50 28 C68 28 76 40 72 70 L64 70 C66 50 62 40 50 38 C38 40 34 50 36 70Z" fill="${a.hair}"/>`,
  }[a.style];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="50" fill="${a.bg}"/>
    <path d="M22 100 C24 76 38 70 50 70 C62 70 76 76 78 100Z" fill="${a.extra ?? "#8A6A4F"}" opacity="0.85"/>
    <rect x="44" y="60" width="12" height="12" rx="5" fill="${a.skin}"/>
    <ellipse cx="50" cy="48" rx="19" ry="21" fill="${a.skin}"/>
    ${hair}
    <circle cx="43" cy="49" r="1.8" fill="#2B211B"/><circle cx="57" cy="49" r="1.8" fill="#2B211B"/>
    <path d="M44 57 Q50 61 56 57" stroke="#2B211B" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <circle cx="39" cy="55" r="3" fill="#E58E73" opacity="0.35"/><circle cx="61" cy="55" r="3" fill="#E58E73" opacity="0.35"/>
  </svg>`;
}
for (const a of avatars) write(`public/avatars/${a.id}.svg`, avatar(a));

// ---------- postcards (instant photos) ----------
type Scene = "chai" | "tree" | "temple" | "lake" | "lane" | "flowers" | "park" | "gate" | "bakery" | "evening";
const sky = (top: string, bot: string) =>
  `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs><rect width="300" height="300" fill="url(#s)"/>`;
const ground = (c: string) => `<path d="M0 220 C80 210 200 230 300 214 L300 300 L0 300Z" fill="${c}"/>`;
const ink = `stroke="#3B2F25" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;

const scenes: Record<Scene, string> = {
  chai:
    sky("#F9D9A6", "#F4ECDD") + ground("#D9B98C") +
    `<rect x="70" y="120" width="160" height="100" rx="6" fill="#4F6D7A" ${ink}/><path d="M60 120 L240 120 L225 92 L75 92Z" fill="#C8643B" ${ink}/>
     <path d="M75 92 L90 120 M105 92 L115 120 M135 92 L140 120 M165 92 L160 120 M195 92 L185 120 M225 92 L210 120" ${ink} fill="none"/>
     <rect x="95" y="150" width="30" height="26" rx="3" fill="#F4ECDD" ${ink}/><path d="M125 156 C135 156 135 170 125 170" fill="none" ${ink}/>
     <path d="M102 140 C98 132 108 130 104 122 M114 140 C110 132 120 130 116 122" fill="none" stroke="#7A6A58" stroke-width="1.6" stroke-linecap="round"/>
     <circle cx="185" cy="165" r="16" fill="#D98E3A" ${ink}/>`,
  tree:
    sky("#CFE3D3", "#F4ECDD") + ground("#B8C99A") +
    `<path d="M140 230 C142 190 136 160 146 130 L158 130 C164 160 158 190 162 230Z" fill="#7A5236" ${ink}/>
     <circle cx="150" cy="105" r="62" fill="#6E9A62" ${ink}/><circle cx="105" cy="120" r="36" fill="#7FAB6E" ${ink}/><circle cx="198" cy="118" r="38" fill="#7FAB6E" ${ink}/>
     <g fill="#D9573B"><circle cx="128" cy="88" r="5"/><circle cx="170" cy="76" r="5"/><circle cx="190" cy="110" r="5"/><circle cx="112" cy="122" r="5"/><circle cx="152" cy="118" r="5"/><circle cx="220" cy="208" r="4"/><circle cx="90" cy="214" r="4"/></g>`,
  temple:
    sky("#F7D08A", "#F4ECDD") + ground("#D8BE94") +
    `<path d="M150 40 L190 110 L110 110Z" fill="#E9A23B" ${ink}/><path d="M150 26 L150 40" ${ink}/><circle cx="150" cy="24" r="4" fill="#C8643B"/>
     <rect x="100" y="110" width="100" height="95" fill="#F4E6CC" ${ink}/><path d="M135 205 L135 160 C135 145 165 145 165 160 L165 205" fill="#C8643B" ${ink}/>
     <path d="M80 205 L220 205 L230 222 L70 222Z" fill="#E8D7B5" ${ink}/>
     <path d="M60 70 L95 80 M240 70 L205 80" stroke="#C8643B" stroke-width="2" stroke-dasharray="3 5"/>`,
  lake:
    sky("#BFDCE3", "#F4ECDD") +
    `<path d="M0 170 C60 160 120 175 180 165 C230 158 270 168 300 162 L300 300 L0 300Z" fill="#7FB3C2" ${ink}/>
     <path d="M30 200 q10 -6 20 0 t20 0 M120 225 q10 -6 20 0 t20 0 M200 195 q10 -6 20 0 t20 0 M70 255 q10 -6 20 0 t20 0 M190 255 q10 -6 20 0 t20 0" fill="none" stroke="#F4ECDD" stroke-width="2" stroke-linecap="round"/>
     <circle cx="230" cy="70" r="22" fill="#F2B45E"/>
     <path d="M20 165 L20 120 M28 165 L30 128 M36 165 L34 132" ${ink}/><path d="M100 90 q6 -6 12 0 q6 -6 12 0" fill="none" ${ink}/>`,
  lane:
    sky("#F6E2BC", "#F4ECDD") +
    `<path d="M120 300 L145 140 L155 140 L180 300Z" fill="#D7C3A0" ${ink}/>
     <rect x="20" y="110" width="80" height="150" fill="#E9B8A0" ${ink}/><rect x="200" y="100" width="85" height="160" fill="#BFD8C2" ${ink}/>
     <rect x="38" y="140" width="18" height="22" fill="#4F6D7A" ${ink}/><rect x="66" y="140" width="18" height="22" fill="#4F6D7A" ${ink}/>
     <rect x="218" y="130" width="20" height="24" fill="#4F6D7A" ${ink}/><rect x="250" y="130" width="20" height="24" fill="#4F6D7A" ${ink}/>
     <path d="M100 120 C130 100 170 100 200 112" fill="none" stroke="#3B2F25" stroke-width="1.4"/><g fill="#D98E3A"><circle cx="120" cy="108" r="3"/><circle cx="150" cy="104" r="3"/><circle cx="180" cy="106" r="3"/></g>`,
  flowers:
    sky("#F6D3C4", "#F4ECDD") + ground("#BCCB98") +
    `<g ${ink}><path d="M60 230 L60 150 M110 230 L112 130 M160 230 L158 150 M210 230 L212 140 M250 230 L248 160" fill="none"/></g>
     <g ${ink}><circle cx="60" cy="146" r="16" fill="#E86A92"/><circle cx="112" cy="126" r="18" fill="#F2B45E"/><circle cx="158" cy="146" r="16" fill="#E86A92"/><circle cx="212" cy="136" r="18" fill="#C8643B"/><circle cx="248" cy="156" r="14" fill="#F2B45E"/></g>
     <g fill="#3B2F25"><circle cx="60" cy="146" r="4"/><circle cx="112" cy="126" r="4"/><circle cx="158" cy="146" r="4"/><circle cx="212" cy="136" r="4"/><circle cx="248" cy="156" r="4"/></g>`,
  park:
    sky("#D3E6CF", "#F4ECDD") + ground("#A9C48C") +
    `<path d="M40 250 C100 230 200 240 270 252" fill="none" stroke="#E8D7B5" stroke-width="16" stroke-linecap="round"/>
     <rect x="110" y="182" width="80" height="10" rx="3" fill="#B07A4F" ${ink}/><path d="M118 192 L118 212 M182 192 L182 212 M110 172 L190 172" ${ink}/>
     <circle cx="60" cy="120" r="34" fill="#6E9A62" ${ink}/><path d="M60 154 L60 205" ${ink}/>
     <circle cx="245" cy="110" r="30" fill="#7FAB6E" ${ink}/><path d="M245 140 L245 200" ${ink}/>`,
  gate:
    sky("#F3E0B8", "#F4ECDD") + ground("#D8BE94") +
    `<rect x="60" y="80" width="30" height="150" fill="#E8D7B5" ${ink}/><rect x="210" y="80" width="30" height="150" fill="#E8D7B5" ${ink}/>
     <path d="M90 100 C130 70 170 70 210 100" fill="none" stroke="#C8643B" stroke-width="8" stroke-linecap="round"/>
     <path d="M100 130 L100 230 M120 130 L120 230 M140 130 L140 230 M160 130 L160 230 M180 130 L180 230 M200 130 L200 230 M92 130 L208 130" ${ink}/>
     <path d="M235 80 C260 60 285 80 280 110 C300 120 290 150 260 140" fill="#E86A92" opacity="0.8"/>`,
  bakery:
    sky("#F8DDB8", "#F4ECDD") + ground("#D9B98C") +
    `<rect x="60" y="100" width="180" height="120" rx="6" fill="#F4E6CC" ${ink}/><path d="M50 100 L250 100 L240 70 L60 70Z" fill="#E9A23B" ${ink}/>
     <rect x="80" y="130" width="140" height="56" rx="4" fill="#BFDCE3" ${ink}/>
     <g ${ink}><ellipse cx="110" cy="168" rx="16" ry="10" fill="#D98E3A"/><ellipse cx="150" cy="168" rx="16" ry="10" fill="#C8643B"/><ellipse cx="190" cy="168" rx="16" ry="10" fill="#D98E3A"/></g>`,
  evening:
    sky("#E9A57A", "#F2D3B0") +
    `<circle cx="150" cy="180" r="44" fill="#F7C873"/><path d="M0 200 C80 190 200 210 300 196 L300 300 L0 300Z" fill="#7A5A4A"/>
     <path d="M30 196 L30 140 M30 140 C40 130 50 130 56 140" ${ink} fill="none"/><circle cx="56" cy="144" r="5" fill="#F7C873"/>
     <path d="M100 80 q8 -8 16 0 q8 -8 16 0 M180 60 q6 -6 12 0 q6 -6 12 0 M210 95 q6 -6 12 0 q6 -6 12 0" fill="none" ${ink}/>`,
};

export const postcardScenes = scenes;

const postcards: [string, Scene][] = [
  ["friend-1", "chai"], ["friend-2", "tree"], ["friend-3", "lane"], ["friend-4", "park"],
  ["creator-1", "temple"], ["creator-2", "gate"], ["creator-3", "bakery"], ["creator-4", "evening"],
  ["paid-1", "lake"],
  ["trace-1", "flowers"], ["trace-2", "chai"], ["trace-3", "tree"], ["trace-4", "lane"], ["trace-5", "evening"], ["trace-6", "park"],
];
for (const [id, scene] of postcards) {
  write(`public/media/${id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">${scenes[scene]}</svg>`);
}
console.log("avatars:", avatars.length, "postcards:", postcards.length);
