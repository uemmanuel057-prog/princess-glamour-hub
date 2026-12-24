// Draws the six placeholder runway models (public/lookbook/look-N.svg).
// They stand in until real full-length photos are shot (see LOOKBOOK.md).
// Every figure uses the same 600x1200 frame, so the pins in content/looks.json line up.
// Run: node scripts/make-placeholder-looks.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "lookbook");
mkdirSync(out, { recursive: true });

const GOLD = "#F1D871", DEEP = "#B8962E", BLACK = "#0E0E0E", IVORY = "#F7F6F2";
const ARM_L = "M232 275 C 205 330 200 450 192 640";
const ARM_R = "M368 275 C 395 330 400 450 408 640";
const SLEEVE_L = "M232 275 C 205 330 200 450 194 612";
const SLEEVE_R = "M368 275 C 395 330 400 450 406 612";
const LEG_L = "M272 560 L 266 1085";
const LEG_R = "M328 560 L 334 1085";
const stroke = (d, c, w, extra = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${extra.includes("linecap") ? "" : 'stroke-linecap="round"'} ${extra}/>`;

function body({ skin, hair, long }) {
  return [
    long ? `<path d="M246 150 Q 240 250 252 320 L 348 320 Q 360 250 354 150 Z" fill="${hair}"/>` : "",
    stroke(ARM_L, skin, 32), stroke(ARM_R, skin, 32),
    `<circle cx="190" cy="660" r="19" fill="${skin}"/><circle cx="410" cy="660" r="19" fill="${skin}"/>`,
    stroke(LEG_L, skin, 46), stroke(LEG_R, skin, 46),
    `<rect x="283" y="205" width="34" height="60" rx="14" fill="${skin}"/>`,
    `<path d="M222 262 Q 300 246 378 262 L 362 430 Q 300 450 238 430 Z" fill="${skin}"/>`,
    `<path d="M240 420 Q 300 440 360 420 L 366 575 L 234 575 Z" fill="${skin}"/>`,
    `<ellipse cx="300" cy="165" rx="46" ry="56" fill="${skin}"/>`,
    long
      ? `<path d="M250 160 Q 252 98 300 96 Q 352 98 352 160 Q 330 120 300 122 Q 268 122 250 160 Z" fill="${hair}"/>`
      : `<path d="M254 150 Q 258 104 300 102 Q 344 104 348 150 Q 326 128 300 128 Q 274 128 254 150 Z" fill="${hair}"/>`,
  ].join("");
}

const shoes = {
  sneaker: `<path d="M240 1080 h48 q12 0 14 16 v12 h-68 v-12 q0 -16 6 -16 Z" fill="${IVORY}"/><path d="M312 1080 h48 q6 0 6 16 v12 h-68 v-12 q2 -16 14 -16 Z" fill="${IVORY}"/><rect x="234" y="1104" width="68" height="6" fill="${GOLD}"/><rect x="298" y="1104" width="68" height="6" fill="${GOLD}"/>`,
  heel: `<path d="M250 1080 L 284 1080 L 290 1100 L 248 1104 Z" fill="${GOLD}"/><path d="M316 1080 L 350 1080 L 352 1104 L 310 1100 Z" fill="${GOLD}"/>`,
  black: `<path d="M240 1080 h48 q12 0 14 16 v12 h-68 v-12 q0 -16 6 -16 Z" fill="${BLACK}"/><path d="M312 1080 h48 q6 0 6 16 v12 h-68 v-12 q2 -16 14 -16 Z" fill="${BLACK}"/>`,
};

function top({ kind, color, trim = GOLD }) {
  const long = kind === "hoodie" || kind === "jacket";
  const sleeves = long
    ? stroke(SLEEVE_L, color, 48) + stroke(SLEEVE_R, color, 48)
    : stroke("M232 275 C 215 300 210 340 208 385", color, 54) + stroke("M368 275 C 385 300 390 340 392 385", color, 54);
  const torso = `<path d="M222 262 Q 300 250 378 262 L 392 300 L 374 580 Q 300 594 226 580 L 208 300 Z" fill="${color}"/>`;
  const parts = [sleeves, torso];
  if (kind === "hoodie") {
    parts.unshift(`<ellipse cx="300" cy="250" rx="70" ry="34" fill="${color}" stroke="#000" stroke-opacity=".35" stroke-width="3"/>`);
    parts.push(`<path d="M250 470 h100 l14 80 h-128 Z" fill="#000" fill-opacity=".18"/>`, stroke("M288 268 L 284 340", trim, 3), stroke("M312 268 L 316 340", trim, 3));
    parts.push(`<path d="M282 380 l10 -16 8 12 8 -12 10 16 -6 14 h-24 Z" fill="${trim}"/>`);
  }
  if (kind === "tee") parts.push(`<path d="M272 262 Q 300 290 328 262" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="5"/>`, `<path d="M282 360 l10 -16 8 12 8 -12 10 16 -6 14 h-24 Z" fill="${trim}"/>`);
  if (kind === "polo") parts.push(`<path d="M266 258 L 300 300 L 280 312 Z M334 258 L 300 300 L 320 312 Z" fill="${color}" stroke="#000" stroke-opacity=".35" stroke-width="3"/>`, `<circle cx="300" cy="318" r="4" fill="${trim}"/><circle cx="300" cy="340" r="4" fill="${trim}"/>`, stroke("M226 372 L 380 372", trim, 0));
  if (kind === "jacket") parts.push(stroke("M300 262 L 300 580", trim, 4), stroke(SLEEVE_L, trim, 6), stroke(SLEEVE_R, trim, 6), `<path d="M270 258 Q 300 240 330 258 L 322 276 Q 300 266 278 276 Z" fill="${color}" stroke="${trim}" stroke-width="3"/>`);
  return parts.join("");
}

function bottom({ kind, color, trim }) {
  const hips = `<path d="M234 560 L 366 560 L 364 700 L 300 706 L 236 700 Z" fill="${color}"/>`;
  if (kind === "joggers") {
    return hips + stroke("M272 570 L 268 1060", color, 62) + stroke("M328 570 L 332 1060", color, 62) +
      `<rect x="234" y="552" width="132" height="24" rx="8" fill="${color}" stroke="#000" stroke-opacity=".3" stroke-width="3"/>` +
      `<rect x="240" y="1052" width="56" height="18" rx="8" fill="${color}" stroke="#000" stroke-opacity=".35" stroke-width="3"/><rect x="304" y="1052" width="56" height="18" rx="8" fill="${color}" stroke="#000" stroke-opacity=".35" stroke-width="3"/>` +
      (trim ? stroke("M242 580 L 238 1050", trim, 6) + stroke("M358 580 L 362 1050", trim, 6) : "");
  }
  // straight tailored trousers
  return hips + stroke("M270 570 L 264 1078", color, 66, 'stroke-linecap="butt"') + stroke("M330 570 L 336 1078", color, 66, 'stroke-linecap="butt"') +
    stroke("M270 600 L 264 1070", "#000", 2, 'stroke-opacity=".35"') + stroke("M330 600 L 336 1070", "#000", 2, 'stroke-opacity=".35"');
}

function gown({ id, sequin }) {
  const fill = sequin ? `url(#${id}-seq)` : `url(#${id}-satin)`;
  const defs = sequin
    ? `<pattern id="${id}-seq" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${DEEP}"/><circle cx="4" cy="4" r="3" fill="${GOLD}"/><circle cx="11" cy="11" r="3" fill="#ffe9a6"/></pattern>`
    : `<linearGradient id="${id}-satin" x1="0" x2="1"><stop offset="0" stop-color="#050505"/><stop offset=".38" stop-color="#2b2b2b"/><stop offset=".5" stop-color="#0a0a0a"/><stop offset=".72" stop-color="#262626"/><stop offset="1" stop-color="#050505"/></linearGradient>`;
  return {
    defs,
    svg: `<path d="M234 266 Q 300 292 366 266 L 360 420 Q 352 500 345 530 Q 420 800 474 1112 Q 300 1140 126 1112 Q 180 800 255 530 Q 248 500 240 420 Z" fill="${fill}"/>` +
      stroke("M240 266 L 250 250", sequin ? GOLD : "#222", 6) + stroke("M360 266 L 350 250", sequin ? GOLD : "#222", 6),
  };
}

const extras = {
  cap: `<path d="M252 142 Q 256 92 300 90 Q 346 92 350 142 Z" fill="${BLACK}"/><ellipse cx="334" cy="142" rx="48" ry="9" fill="${BLACK}"/><path d="M292 118 l5 -8 3 6 3 -6 5 8 -3 6 h-10 Z" fill="${GOLD}"/>`,
  bag: `<path d="M412 648 Q 440 600 468 690" fill="none" stroke="${DEEP}" stroke-width="6"/><path d="M386 772 L 386 736 Q 440 676 494 736 L 494 772 Z" fill="#8F8A84"/><rect x="430" y="726" width="20" height="12" rx="3" fill="${GOLD}"/>`,
  bangles: [612, 622, 632].map((y, i) => `<ellipse cx="${191 + i}" cy="${y}" rx="22" ry="6" fill="none" stroke="${GOLD}" stroke-width="4"/>`).join(""),
  watch: `<rect x="176" y="608" width="32" height="30" rx="6" fill="${BLACK}"/><circle cx="192" cy="623" r="10" fill="${GOLD}"/><circle cx="192" cy="623" r="6" fill="${BLACK}"/>`,
  ring: `<circle cx="418" cy="668" r="7" fill="none" stroke="${GOLD}" stroke-width="3"/><path d="M418 655 l3 -7 3 7 -3 3 Z" fill="#fff"/>`,
  scarf: `<ellipse cx="300" cy="262" rx="50" ry="18" fill="${BLACK}" stroke="${GOLD}" stroke-width="4"/>` + stroke("M288 272 L 276 440", BLACK, 28) + stroke("M314 272 L 326 430", BLACK, 28) +
    stroke("M282 300 L 278 420", GOLD, 4) + stroke("M320 300 L 324 410", GOLD, 4),
};

const shadow = `<ellipse cx="300" cy="1122" rx="150" ry="16" fill="#000" fill-opacity=".45"/>`;

// Order and skin tones follow content/looks.json (Look 01-06). Tones are lit mid-values so the flat
// figures read clearly on black; real photos replace them per slot (see LOOKBOOK.md).
const looks = [
  { n: 1, skin: "#3D2418", hair: "#0B0806", long: true, gown: { sequin: true }, shoes: "heel", extras: ["bangles", "ring"] }, // deep espresso
  { n: 2, skin: "#A8693B", hair: "#120C08", long: true, gown: { sequin: false }, shoes: "heel", extras: ["scarf", "watch"] }, // warm caramel
  { n: 3, skin: "#5E3222", hair: "#0B0806", top: { kind: "polo", color: IVORY, trim: DEEP }, bottom: { kind: "joggers", color: BLACK, trim: GOLD }, shoes: "sneaker", extras: ["cap"] }, // rich mahogany
  { n: 4, skin: "#B98A5E", hair: "#1A110B", long: true, top: { kind: "tee", color: BLACK }, bottom: { kind: "trousers", color: IVORY }, shoes: "heel", extras: [] }, // medium olive
  { n: 5, skin: "#C68F5E", hair: "#2A1A10", top: { kind: "hoodie", color: BLACK }, bottom: { kind: "joggers", color: "#2A2A2A" }, shoes: "sneaker", extras: ["bag"] }, // honey bronze
  { n: 6, skin: "#ECCBA9", hair: "#4A2F1D", top: { kind: "jacket", color: BLACK }, bottom: { kind: "joggers", color: BLACK, trim: GOLD }, shoes: "black", extras: ["cap"] }, // fair warm ivory
];

for (const l of looks) {
  const id = `look${l.n}`;
  const g = l.gown ? gown({ id, sequin: l.gown.sequin }) : null;
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 1200" width="600" height="1200">`,
    `<title>Placeholder runway model ${l.n}</title>`,
    `<defs>${g ? g.defs : ""}</defs>`,
    shadow,
    body(l),
    shoes[l.shoes],
    l.bottom ? bottom(l.bottom) : "",
    l.top ? top(l.top) : "",
    g ? g.svg : "",
    ...l.extras.map((e) => extras[e]),
    `</svg>`,
  ].join("\n");
  writeFileSync(join(out, `look-${l.n}.svg`), svg);
}
console.log(`Wrote ${looks.length} placeholder models to public/lookbook/`);
