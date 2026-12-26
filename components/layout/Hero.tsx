import type { ReactNode } from "react";

const cream = "#fff4e6";
const yellow = "#ffc247";
const teal = "#0f7c80";
const dark = "#4a1408";
const red = "#d2391d";

/** Puts a drawing on its center point, tilted and scaled. */
function Place({
  at: [x, y, tilt = 0, scale = 1],
  size: [w, h],
  children,
}: {
  at: [x: number, y: number, tilt?: number, scale?: number];
  size: [width: number, height: number];
  children: ReactNode;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${tilt}) scale(${scale}) translate(${-w / 2} ${-h / 2})`}
    >
      {children}
    </g>
  );
}

type At = Parameters<typeof Place>[0]["at"];

/** The frame with handles around something that is being edited. */
function Selection({ w, h }: { w: number; h: number }) {
  const spots = [-7, w + 7].flatMap((x) => [-7, h + 7].map((y) => [x, y]));
  return (
    <g fill="#fff" stroke="#fff" strokeWidth="2">
      <rect x="-7" y="-7" width={w + 14} height={h + 14} fill="none" />
      {spots.map(([x, y]) => (
        <rect key={`${x} ${y}`} x={x - 4} y={y - 4} width="8" height="8" stroke={teal} />
      ))}
    </g>
  );
}

function CoffeePoster({ at }: { at: At }) {
  return (
    <Place at={at} size={[130, 176]}>
      <rect width="130" height="176" rx="8" fill={cream} />
      <rect x="8" y="8" width="114" height="104" rx="5" fill={yellow} />
      <circle cx="65" cy="62" r="38" fill="#ffdd94" />
      <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round">
        <path d="M82 58h5a8 8 0 0 1 0 16h-6" />
        <path d="M56 42c-4-5 4-8 0-13M70 42c-4-5 4-8 0-13" strokeWidth="3.5" />
      </g>
      <path d="M43 50h40v18a18 18 0 0 1-18 18h-4a18 18 0 0 1-18-18z" fill={red} />
      <rect x="8" y="121" width="78" height="12" rx="3" fill={dark} />
      <rect x="8" y="139" width="56" height="6" rx="3" fill="#d9b9a6" />
      <rect x="8" y="153" width="46" height="14" rx="7" fill={red} />
      <circle cx="105" cy="148" r="17" fill={teal} />
      <path d="M97 148h16M105 140v16" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <Selection w={130} h={176} />
    </Place>
  );
}

function SalePoster({ at }: { at: At }) {
  return (
    <Place at={at} size={[130, 176]}>
      <rect width="130" height="176" rx="8" fill={teal} />
      <text
        x="65"
        y="44"
        textAnchor="middle"
        fontSize="42"
        fontWeight="900"
        fill={yellow}
      >
        SALE
      </text>
      <circle cx="65" cy="98" r="42" fill="#1a9599" />
      <path
        d="M52 68c4 8 22 8 26 0l20 9-6 20-9-2v34H47V95l-9 2-6-20z"
        fill={cream}
      />
      <rect x="28" y="148" width="74" height="16" rx="8" fill={yellow} />
      <rect x="42" y="154" width="46" height="4" rx="2" fill={dark} />
    </Place>
  );
}

function Picture({ at }: { at: At }) {
  return (
    <Place at={at} size={[92, 72]}>
      <rect width="92" height="72" rx="7" fill={cream} />
      <rect x="6" y="6" width="80" height="60" rx="4" fill="#9fd8d6" />
      <circle cx="67" cy="22" r="7" fill={yellow} />
      <path d="M6 58l22-26 17 19 11-11 30 26H10a4 4 0 0 1-4-4z" fill={teal} />
    </Place>
  );
}

/** Color cards, opened like a fan. */
function Swatches({ at }: { at: At }) {
  return (
    <Place at={at} size={[30, 90]}>
      {[teal, yellow, "#f28b6b", cream].map((color, i) => (
        <g key={color} transform={`rotate(${i * 21 - 32} 15 80)`}>
          <rect width="30" height="90" rx="5" fill="#fff" />
          <rect x="3" y="3" width="24" height="62" rx="3" fill={color} />
        </g>
      ))}
      <circle cx="15" cy="80" r="3.5" fill={dark} />
    </Place>
  );
}

function TextBox({ at }: { at: At }) {
  return (
    <Place at={at} size={[92, 62]}>
      <text x="46" y="50" textAnchor="middle" fontSize="60" fontWeight="900" fill={cream}>
        Aa
      </text>
      <Selection w={92} h={62} />
    </Place>
  );
}

function Pencil({ at }: { at: At }) {
  return (
    <Place at={at} size={[18, 130]}>
      <path d="M0 8a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v8H0z" fill="#f28b6b" />
      <path d="M0 16h18v7H0z" fill="#e9e2da" />
      <path d="M0 23h18v82H0z" fill={yellow} />
      <path d="M6 23h6v82H6z" fill="#ffd57f" />
      <path d="M0 105h18l-9 25z" fill={cream} />
      <path d="M6 121h6l-3 9z" fill={dark} />
    </Place>
  );
}

function Pointer({ at }: { at: At }) {
  return (
    <Place at={at} size={[26, 34]}>
      <path
        d="M2 2l22 14-10 2.5L8.5 28z"
        fill={dark}
        stroke="#fff"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </Place>
  );
}

function Sparkle({ at }: { at: At }) {
  return (
    <Place at={at} size={[24, 24]}>
      <path
        d="M12 0c1.5 7.5 4.5 10.5 12 12-7.5 1.5-10.5 4.5-12 12-1.5-7.5-4.5-10.5-12-12 7.5-1.5 10.5-4.5 12-12z"
        fill={yellow}
        className="origin-center animate-twinkle [transform-box:fill-box]"
        style={{ animationDelay: `${-at[0] % 4}s` }}
      />
    </Place>
  );
}

/** Red work table with the things to make a poster, behind the title and tabs. */
export default function Hero() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-x-0 top-0 -z-10 h-[9.375rem] overflow-hidden bg-accent bg-[radial-gradient(rgb(255_255_255/0.18)_1px,transparent_1.5px)] bg-size-[1.25rem_1.25rem] lg:h-[20.625rem]"
    >
      <svg
        viewBox="0 0 390 150"
        preserveAspectRatio="xMidYMin meet"
        className="size-full lg:hidden"
      >
        <CoffeePoster at={[90, 45, -9, 0.38]} />
        <Pointer at={[119, 74, 0, 0.55]} />
        <Sparkle at={[128, 16, 0, 0.55]} />
        <SalePoster at={[292, 45, 9, 0.4]} />
        <Sparkle at={[256, 72, 0, 0.5]} />
      </svg>
      <svg viewBox="0 0 1440 330" className="w-full max-lg:hidden">
        <Picture at={[178, 68, -9, 1.1]} />
        <Swatches at={[322, 82, 0, 1]} />
        <CoffeePoster at={[524, 73, -6, 0.66]} />
        <Pointer at={[578, 130, 0, 0.85]} />
        <Sparkle at={[600, 34, 0, 0.9]} />
        <Sparkle at={[866, 150, 0, 0.8]} />
        <SalePoster at={[950, 97, 7, 0.92]} />
        <Pencil at={[1084, 98, 32, 1.05]} />
        <TextBox at={[1230, 92, -5, 1.1]} />
        <Sparkle at={[1318, 160, 0, 1]} />
      </svg>
    </div>
  );
}
